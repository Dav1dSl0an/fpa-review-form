import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environments';

@Injectable({
  providedIn: 'root',
})
export class ReviewFormService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;
  private accessToken = 'unfurnpu8854954jmd95';
  private headers = {
    Authorization: `Bearer ${this.accessToken}`,
  };

  postReview(form_data: any): Observable<any> {
    return this.http.post<any>(this.apiUrl + '/reviews', form_data, {
      headers: this.headers,
    });
  }
}
