import { Component, OnInit, OnDestroy, inject, NgZone, ChangeDetectorRef } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Subject, takeUntil } from 'rxjs';
import { DatePipe } from '@angular/common';
import { environment } from '../../environments/environments';

const API_URL = environment.apiUrl + '/reviews';

export interface ReviewImage {
  hasImage: boolean;
  mimeType: string;
  sizeKB: number;
  fileName: string;
  // populated after lazy-loading the full record
  dataUri?: string;
}

export interface Review {
  _id: string;
  name: string;
  rating: number;
  title: string;
  body: string;
  image: ReviewImage | null;
  createdAt: string;
  // UI state
  imageLoading?: boolean;
  imageError?: boolean;
  expanded?: boolean;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

@Component({
  selector: 'app-review-list',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './review-list.component.html',
  styleUrls: ['./review-list.component.scss'],
})
export class ReviewListComponent implements OnInit, OnDestroy {
  reviews: Review[] = [];
  pagination: Pagination | null = null;
  loading = true;
  error: string | null = null;
  currentPage = 1;
  private cdr = inject(ChangeDetectorRef);

  private http = inject(HttpClient);
  private zone = inject(NgZone);
  private destroy$ = new Subject<void>();

  ngOnInit(): void {
    this.loadReviews(1);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadReviews(page: number): void {
    this.loading = true;
    this.error = null;

    this.http
      .get<{ reviews: Review[]; pagination: Pagination }>(`${API_URL}?page=${page}&limit=10`)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.reviews = res.reviews;

          this.pagination = res.pagination;
          this.currentPage = page;
          this.loading = false;
          // Eager-load images for reviews that have one — needed for avatars
          this.reviews.filter((r) => r.image?.hasImage).forEach((r) => this.loadImage(r));
          this.cdr.detectChanges();
        },
        error: (err: HttpErrorResponse) => {
          this.error = err.error?.message ?? 'Failed to load reviews.';
          this.loading = false;
        },
      });
  }

  // Lazily fetch the full image for a card when it's first viewed
  loadImage(review: Review): void {
    if (!review.image?.hasImage || review.image.dataUri || review.imageLoading) return;

    review.imageLoading = true;

    this.http
      .get<{ review: Review }>(`${API_URL}/${review._id}`)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.zone.run(() => {
            if (review.image && res.review.image) {
              review.image.dataUri = (res.review.image as any).dataUri;
            }
            review.imageLoading = false;
            this.cdr.detectChanges();
          });
        },
        error: () => {
          review.imageLoading = false;
          review.imageError = true;
          this.cdr.detectChanges();
        },
      });
  }

  toggleExpanded(review: Review): void {
    review.expanded = !review.expanded;
    // Trigger image load when expanding
    if (review.expanded) this.loadImage(review);
  }

  starsArray(rating: number): number[] {
    return Array.from({ length: 5 }, (_, i) => i + 1);
  }

  get averageRating(): string {
    if (!this.reviews.length) return '—';
    const avg = this.reviews.reduce((sum, r) => sum + r.rating, 0) / this.reviews.length;
    return avg.toFixed(1);
  }

  get ratingDistribution(): { star: number; count: number; pct: number }[] {
    return [5, 4, 3, 2, 1].map((star) => {
      const count = this.reviews.filter((r) => r.rating === star).length;
      return { star, count, pct: this.reviews.length ? (count / this.reviews.length) * 100 : 0 };
    });
  }

  trackByReview(_: number, r: Review): string {
    return r._id;
  }
}
