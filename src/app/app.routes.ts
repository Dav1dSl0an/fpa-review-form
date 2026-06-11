import { Routes } from '@angular/router';
import { ReviewFormComponent } from './review/review-form.component';
import { ReviewListComponent } from './review-list/review-list.component';
import { Header } from './header/header';
export const routes: Routes = [
  {
    component: Header,
    path: '',
    children: [
      { path: 'leave-a-review', component: ReviewFormComponent },
      { path: 'reviews', component: ReviewListComponent },
    ],
  },
];
