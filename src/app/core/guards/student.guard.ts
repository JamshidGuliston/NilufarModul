import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { StudentAuthService } from '../services/student-auth.service';

export const studentGuard = () => {
    const router = inject(Router);
    const auth = inject(StudentAuthService);

    if (auth.isLoggedIn()) {
        return true;
    }

    return router.createUrlTree(['/student/login']);
};
