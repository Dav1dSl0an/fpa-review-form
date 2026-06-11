import { Component } from '@angular/core';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  selector: 'app-header',
  imports: [
    CommonModule,
    MatToolbarModule,
    MatButtonModule,
    RouterLink,
    RouterOutlet,
    MatSelectModule,
    MatFormFieldModule,
    FormsModule,
    ReactiveFormsModule,
  ],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  formList = new FormControl('');

  formListItems: any[] = [
    { label: 'Registration Form 2026', value: '/regform2026' },
    { label: 'Exhibitor Level Registration', value: '/exhibitor-level-form' },
    { label: 'Exhibitor Bronze Registration', value: '/exhibitor-bronze-form' },
    { label: 'Exhibitor Silver Registration', value: '/exhibitor-silver-form' },
    { label: 'Exhibitor Gold Registration', value: '/exhibitor-gold-form' },
    { label: 'Exhibitor Platinum Registration', value: '/exhibitor-platinum-form' },
    { label: 'Proposal Form', value: '/proposal-form' },
  ];

  constructor(private router: Router) {}

  onChangeForm($event: any) {
    console.log($event.value);
    this.router.navigate([$event.value]);
  }
}
