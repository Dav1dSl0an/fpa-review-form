import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject, NgZone } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { ReviewFormService } from '../services/review-form.service';

const MAX_FILE_SIZE_MB = 1;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

@Component({
  selector: 'app-review-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './review-form.component.html',
  styleUrls: ['./review-form.component.scss'],
})
export class ReviewFormComponent implements OnInit, OnDestroy {
  reviewForm!: FormGroup;
  submitted = false;
  submitting = false;
  submitSuccess = false;
  submitError: string | null = null;
  private cdr = inject(ChangeDetectorRef);
  reviewService = inject(ReviewFormService);

  // Star rating
  hoveredStar = 0;
  stars = [1, 2, 3, 4, 5];
  starLabels: Record<number, string> = {
    1: 'Poor',
    2: 'Fair',
    3: 'Good',
    4: 'Great',
    5: 'Excellent',
  };

  // Image upload
  imagePreview: string | null = null;
  imageFileName: string | null = null;
  imageFileSizeKB: number | null = null;
  imageError: string | null = null;
  isDragOver = false;
  private imageBase64: string | null = null;
  private imageType: string | null = null;

  private destroy$ = new Subject<void>();
  private zone = inject(NgZone);

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.reviewForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]],
      company: [''],
      rating: [0, [Validators.required, Validators.min(1), Validators.max(5)]],
      title: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(80)]],
      body: ['', [Validators.required, Validators.minLength(20), Validators.maxLength(1000)]],
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ─── Getters ────────────────────────────────────────────────────────────────

  get f() {
    return this.reviewForm.controls;
  }
  get currentRating(): number {
    return this.reviewForm.get('rating')?.value ?? 0;
  }
  get bodyLength(): number {
    return this.reviewForm.get('body')?.value?.length ?? 0;
  }
  get maxFileSizeMB(): number {
    return MAX_FILE_SIZE_MB;
  }

  // ─── Stars ──────────────────────────────────────────────────────────────────

  setRating(star: number): void {
    this.reviewForm.patchValue({ rating: star });
    this.reviewForm.get('rating')?.markAsTouched();
  }

  setHovered(star: number): void {
    this.hoveredStar = star;
  }
  clearHover(): void {
    this.hoveredStar = 0;
  }

  isStarActive(star: number): boolean {
    return star <= (this.hoveredStar || this.currentRating);
  }

  getStarLabel(): string {
    const v = this.hoveredStar || this.currentRating;
    return v ? this.starLabels[v] : 'Select a rating';
  }

  // ─── Image Upload ────────────────────────────────────────────────────────────

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      this.processFile(input.files[0]);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = false;
    const file = event.dataTransfer?.files[0];
    if (file) this.processFile(file);
  }

  private processFile(file: File): void {
    this.imageError = null;

    if (!ALLOWED_TYPES.includes(file.type)) {
      this.imageError = `Unsupported file type. Please upload a JPEG, PNG, WEBP, or GIF.`;
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
      this.imageError = `Image too large (${sizeMB} MB). Maximum allowed size is ${MAX_FILE_SIZE_MB} MB.`;
      return;
    }

    this.imageFileName = file.name;
    this.imageFileSizeKB = Math.round(file.size / 1024);
    this.imageType = file.type;

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;

      // Store just the base64 data (strip the data URI prefix) for the API
      this.imageBase64 = result.split(',')[1].replace(/\s/g, '');
      // Keep the full data URI for the preview
      this.imagePreview = result;
      this.cdr.detectChanges();
    };
    reader.readAsDataURL(file);
  }

  removeImage(): void {
    this.imagePreview = null;
    this.imageBase64 = null;
    this.imageType = null;
    this.imageFileName = null;
    this.imageFileSizeKB = null;
    this.imageError = null;
  }

  // ─── Submit ──────────────────────────────────────────────────────────────────

  onSubmit(): void {
    this.submitted = true;
    this.submitError = null;

    if (this.reviewForm.invalid) return;

    const payload = {
      ...this.reviewForm.value,
      ...(this.imageBase64
        ? {
            image: {
              data: this.imageBase64,
              mimeType: this.imageType,
              fileName: this.imageFileName,
              sizeKB: this.imageFileSizeKB,
            },
          }
        : {}),
    };

    this.submitting = true;

    this.reviewService
      .postReview(payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.submitting = false;
          this.submitSuccess = true;
          this.cdr.detectChanges();
          console.log('Review submitted successfully', response, this.submitting);
        },
        error: (err) => {
          this.submitting = false;
          this.submitError = err.error?.message ?? 'Something went wrong. Please try again.';
          console.error('Error submitting review', err);
        },
      });
  }

  onReset(): void {
    this.submitted = false;
    this.submitting = false;
    this.submitSuccess = false;
    this.submitError = null;
    this.hoveredStar = 0;
    this.reviewForm.reset({ rating: 0 });
    this.removeImage();
  }
}
