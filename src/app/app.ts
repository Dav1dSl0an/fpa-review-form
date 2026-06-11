import { Component, signal, Input, ElementRef } from '@angular/core';
import { RouterOutlet, RouterModule, Router } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('fpa-review-form');
  @Input() initialRoute: string = '/'; // Default to the home route

  constructor(
    private router: Router,
    private el: ElementRef,
  ) {
    const initialRoute = this.el.nativeElement.getAttribute('initialRoute');
    if (initialRoute) {
      this.initialRoute = initialRoute;
    } else {
      this.initialRoute = '/';
    }

    console.log('Initial route from attribute:', this.initialRoute);
  }

  ngOnInit() {
    console.log('Initial route:', this.initialRoute);

    this.router.navigate([this.initialRoute]);
  }
}
