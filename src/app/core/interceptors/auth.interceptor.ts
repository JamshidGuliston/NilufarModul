import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  let apiReq = req;

  // 1. Base URL qo'shish (nisbiy URL lar uchun)
  if (req.url.startsWith('/')) {
    apiReq = apiReq.clone({ url: `${environment.apiUrl}${req.url}` });
  }

  // 2. Authorization token qo'shish (teacher yoki student)
  const token = localStorage.getItem('teacher_token') || localStorage.getItem('student_token');

  if (token) {
    apiReq = apiReq.clone({
      headers: apiReq.headers.set('Authorization', `Token ${token}`)
    });
  }

  return next(apiReq);
};
