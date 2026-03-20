import { Injectable, signal } from '@angular/core';

export type LangCode = 'uz' | 'en';

const TRANSLATIONS: Record<LangCode, Record<string, string>> = {
    en: {
        // Header
        'NAV.HOME': 'HOME',
        'NAV.MODULE': 'MODULE',
        'NAV.CURRICULUM': 'CURRICULUM',
        'NAV.TOOLS': 'TOOLS',
        'NAV.ASSESSMENT': 'ASSESSMENT',
        'NAV.LOGIN': 'LOGIN',
        'NAV.GET_STARTED': 'GET STARTED',

        // Hero
        'HERO.BADGE': 'Premium Educational Experience',
        'HERO.TITLE_1': 'Elevate Your',
        'HERO.TITLE_2': 'Economic &',
        'HERO.TITLE_3': 'Communication Mastery',
        'HERO.SUBTITLE': 'A revolutionary approach to mastering economics and English simultaneously. Unlock your true potential with our dual-focus curriculum.',
        'HERO.BTN_EXPLORE': 'Explore Modules',
        'HERO.BTN_VIEW': 'View Curriculum',
        'HERO.PANEL_TITLE': 'Growth Trajectory',
        'HERO.STAT_1_VAL': '+145%',
        'HERO.STAT_1_LBL': 'Knowledge Growth',
        'HERO.STAT_2_VAL': 'Top 1%',
        'HERO.STAT_2_LBL': 'Performance',

        // Module
        'MODULE.TAG': 'MODULE OVERVIEW',
        'MODULE.TITLE': 'The Perfect Fusion',
        'MODULE.SUBTITLE': 'Bridging the gap between economic theory and practical communication',
        'MODULE.L_TITLE': 'Economics Foundation',
        'MODULE.L_1': 'Macro & Micro Principles',
        'MODULE.L_2': 'Supply & Demand Dynamics',
        'MODULE.L_3': 'Market Structures',
        'MODULE.L_4': 'Global Trade & Forex',
        'MODULE.R_TITLE': 'Professional English',
        'MODULE.R_1': 'Public Speaking',
        'MODULE.R_2': 'Debate & Negotiation',
        'MODULE.R_3': 'Business Writing',
        'MODULE.R_4': 'Pitching Ideas',

        // Journey
        'JOURNEY.TAG': 'JOURNEY MAP',
        'JOURNEY.TITLE': 'Your Path to Mastery',
        'JOURNEY.SUBTITLE': 'Step-by-step roadmap tailored for your ultimate success',

        // Curriculum
        'CURRICULUM.TAG': 'CURRICULUM MODULES',
        'CURRICULUM.TITLE': 'Exclusive Course Material',

        // Tools
        'TOOLS.TAG': 'LEARNING TOOLS',
        'TOOLS.TITLE': 'Advanced Toolkit',
        'TOOLS.TT_1': 'AI ASSESSMENT',
        'TOOLS.TD_1': 'Advanced algorithms provide real-time automated academic assessment.',
        'TOOLS.TT_2': 'INTERACTIVE QUIZZES',
        'TOOLS.TD_2': 'Engaging productive pedagogical and communication evaluation methods.',
        'TOOLS.TT_3': 'SMART TRACKER',
        'TOOLS.TD_3': 'Adaptive tracking system ensuring you hit every academic milestone.',
        'TOOLS.TT_4': 'PEER FEEDBACK',
        'TOOLS.TD_4': 'Robust peer-to-peer review system for community-driven growth.',

        // Assessment
        'ASSESSMENT.TAG': 'PERFORMANCE METRICS',
        'ASSESSMENT.TITLE': 'Assessment & Evaluation',
        'ASSESSMENT.SUBTITLE': 'Comprehensive data-driven insights into your combined skill progression.',
        'ASSESSMENT.LBL_1': 'Language Accuracy',
        'ASSESSMENT.LBL_2': 'Economic Theory',
        'ASSESSMENT.LBL_3': 'Critical Thinking',
        'ASSESSMENT.LBL_4': 'Presentation Skills',
        'ASSESSMENT.LBL_5': 'Team Collaboration',

        // CTA
        'CTA.TAG': 'START YOUR JOURNEY',
        'CTA.TITLE': 'Ready to Transform<br>Your <span class="gradient-text">Future</span>?',
        'CTA.SUBTITLE': 'Join thousands of students mastering economics and professional English through our revolutionary platform.',
        'CTA.BTN': 'Create Free Account',

        // Footer
        'FOOTER.DESC': 'The premier platform for mastering economics and professional communication simultaneously.',
        'FOOTER.PRODUCTS': 'Products',
        'FOOTER.RESOURCES': 'Resources',
        'FOOTER.LEGAL': 'Legal',
        'FOOTER.COPYRIGHT': '© 2026 EconEnglish. All rights reserved.',

        // Student Layout
        'STUDENT.NAV.DASHBOARD': 'DASHBOARD',
        'STUDENT.NAV.COURSES': 'COURSES',
        'STUDENT.NAV.PROFILE': 'PROFILE',
        'STUDENT.DEFAULT_NAME': 'Student',

        // Student Dashboard
        'STUDENT.DASHBOARD.SUBTITLE': 'Keep learning today',
        'STUDENT.STAT.MY_COURSES': 'My Courses',
        'STUDENT.STAT.COMPLETED': 'Completed',
        'STUDENT.STAT.ASSIGNMENTS': 'Assignments',
        'STUDENT.STAT.AVG_SCORE': 'Average Score',
        'STUDENT.DASHBOARD.ACTIVE_COURSES': 'Active Courses',
        'STUDENT.DASHBOARD.SEE_ALL': 'See All →',
        'STUDENT.DASHBOARD.NO_COURSES': 'You haven\'t enrolled in any courses yet.',
        'STUDENT.DASHBOARD.GO_COURSES': 'Go to Courses',
        'STUDENT.DASHBOARD.RECENT_ATTEMPTS': 'Recent Assignments',
        'STUDENT.DASHBOARD.IN_PROGRESS': 'In Progress',

        // Student Courses
        'STUDENT.COURSES.TITLE': 'Courses',
        'STUDENT.COURSES.SUBTITLE': 'All modules and learning resources',
        'STUDENT.LOADING': 'Loading...',
        'STUDENT.COURSES.STAT_TOTAL': 'Total Modules',
        'STUDENT.COURSES.STAT_ENROLLED': 'Enrolled',
        'STUDENT.COURSES.STAT_COMPLETED': 'Completed',
        'STUDENT.COURSES.EMPTY': 'No modules available yet.',
        'STUDENT.COURSES.BADGE_COMPLETE': '✓ Completed',
        'STUDENT.COURSES.LESSON_UNIT': 'lessons',
        'STUDENT.COURSES.BTN_CONTINUE': 'Continue',
        'STUDENT.COURSES.BTN_START': 'Start',
        'STUDENT.COURSES.ENROLLING': 'Enrolling...',
        'STUDENT.COURSES.BTN_ENROLL': '+ Enroll',
        'STUDENT.COURSES.TOAST_SUCCESS': 'You successfully enrolled in',
        'STUDENT.COURSES.TOAST_ERROR': 'Failed to enroll!',

        // Student Module Lessons
        'STUDENT.BACK': '← Back',
        'STUDENT.LESSONS.TITLE': 'Lessons',
        'STUDENT.LESSONS.EMPTY': 'No lessons available yet.',
        'STUDENT.LESSONS.STAGE_UNIT': 'stages',
        'STUDENT.LESSONS.TASK_UNIT': 'tasks',

        // Student Lesson (stages/assignments page)
        'STUDENT.LESSON.DEFAULT_TITLE': 'Lesson',
        'STUDENT.LESSON.STAGES_SECTION': 'Stages',
        'STUDENT.LESSON.TASKS_SECTION': 'Assignments',
        'STUDENT.LESSON.TASK_UNIT': 'tasks',
        'STUDENT.LESSON.DONE_SUFFIX': 'completed',
        'STUDENT.LESSON.STATUS_DONE': 'Completed',
        'STUDENT.LESSON.STATUS_IN_PROGRESS': 'In Progress',
        'STUDENT.LESSON.STATUS_NOT_STARTED': 'Not Started',
        'STUDENT.LESSON.POINTS_UNIT': 'pts',
        'STUDENT.LESSON.EMPTY': 'No content available yet.',
        'STUDENT.LESSON.BTN_VIEW': 'View',
        'STUDENT.LESSON.BTN_CONTINUE': 'Continue',
        'STUDENT.LESSON.BTN_START': 'Start',

        // Student Assignment
        'STUDENT.ASSIGNMENT.DEFAULT_TITLE': 'Assignment',
        'STUDENT.ASSIGNMENT.LOAD_ERROR': 'Failed to load assignment.',
        'STUDENT.ASSIGNMENT.META_POINTS': 'Points',
        'STUDENT.ASSIGNMENT.META_TIME': 'Time',
        'STUDENT.ASSIGNMENT.META_QUESTIONS': 'Questions',
        'STUDENT.ASSIGNMENT.BTN_START': 'Start →',
        'STUDENT.ASSIGNMENT.ANSWERED_SUFFIX': 'answered',
        'STUDENT.ASSIGNMENT.MATCH_HINT': 'Select the correct pair:',
        'STUDENT.ASSIGNMENT.BLANK_PREFIX': 'Blank',
        'STUDENT.ASSIGNMENT.ANSWER_PLACEHOLDER': 'Answer...',
        'STUDENT.ASSIGNMENT.TEXT_PLACEHOLDER': 'Write your answer...',
        'STUDENT.ASSIGNMENT.ESSAY_PLACEHOLDER': 'Write your essay...',
        'STUDENT.ASSIGNMENT.RUBRIC_HINT': 'Scoring criteria:',
        'STUDENT.ASSIGNMENT.WORDS_UNIT': 'words',
        'STUDENT.ASSIGNMENT.WORDS_MAX': 'max',
        'STUDENT.ASSIGNMENT.READ_DONE': '✓ Read',
        'STUDENT.ASSIGNMENT.READ_BTN': 'Mark as read',
        'STUDENT.ASSIGNMENT.VIDEO_WATCHED_PCT': '% watched',
        'STUDENT.ASSIGNMENT.VIDEO_WATCHED': '✓ Watched',
        'STUDENT.ASSIGNMENT.VIDEO_WATCH_BTN': '✓ Mark as watched',
        'STUDENT.ASSIGNMENT.GOAL_PLACEHOLDER': 'Write your goal...',
        'STUDENT.ASSIGNMENT.TASK_PLACEHOLDER': 'Task',
        'STUDENT.ASSIGNMENT.SUBMIT': 'Submit Assignment',
        'STUDENT.ASSIGNMENT.SUBMITTING': 'Submitting...',
        'STUDENT.ASSIGNMENT.RESULT_PASS': 'Completed!',
        'STUDENT.ASSIGNMENT.RESULT_FAIL': 'Try again',
        'STUDENT.ASSIGNMENT.PASS_STATUS': 'Passed ✓',
        'STUDENT.ASSIGNMENT.FAIL_STATUS': 'Failed ✗',
        'STUDENT.ASSIGNMENT.PASS_THRESHOLD': '(60% required)',
        'STUDENT.ASSIGNMENT.DONE_BADGE': '✓ Assignment completed',
        'STUDENT.ASSIGNMENT.BACK_BTN': '← Back',
        'STUDENT.ASSIGNMENT.VIEW_ANSWERS': 'View Answers',
        'STUDENT.ASSIGNMENT.RETRY': 'Try Again →',
        'STUDENT.ASSIGNMENT.AI_GRADING': 'AI is grading...',
        'STUDENT.ASSIGNMENT.RETURN_TO_RESULT': '← Return to Result'
    },
    uz: {
        // Header
        'NAV.HOME': 'ASOSIY',
        'NAV.MODULE': 'MODULLAR',
        'NAV.CURRICULUM': 'DASTUR',
        'NAV.TOOLS': 'VOSITALAR',
        'NAV.ASSESSMENT': 'BAHOLASH',
        'NAV.LOGIN': 'KIRISH',
        'NAV.GET_STARTED': 'BOSHLASH',

        // Hero
        'HERO.BADGE': 'Premium Ta\'lim Tajribasi',
        'HERO.TITLE_1': 'Iqtisodiy va',
        'HERO.TITLE_2': 'Muloqot Mahoratingizni',
        'HERO.TITLE_3': 'Yuksaltiring',
        'HERO.SUBTITLE': 'Iqtisodiyot va ingliz tilini bir vaqtning o\'zida o\'rganishning innovatsion usuli. Ikki yoqlama dasturimiz orqali o\'z salohiyatingizni dunyoga namoyish eting.',
        'HERO.BTN_EXPLORE': 'Modullarni Ko\'rish',
        'HERO.BTN_VIEW': 'Dasturni Ko\'rish',
        'HERO.PANEL_TITLE': 'O\'sish Traektoriyasi',
        'HERO.STAT_1_VAL': '+145%',
        'HERO.STAT_1_LBL': 'Bilim O\'sishi',
        'HERO.STAT_2_VAL': 'Top 1%',
        'HERO.STAT_2_LBL': 'Natijadorlik',

        // Module
        'MODULE.TAG': 'MODUL HAQIDA',
        'MODULE.TITLE': 'Mukammal Birlashuv',
        'MODULE.SUBTITLE': 'Iqtisodiy nazariya va amaliy muloqot o\'rtasidagi ko\'prik',
        'MODULE.L_TITLE': 'Iqtisodiyot Asoslari',
        'MODULE.L_1': 'Makro va Mikro Tamoyillar',
        'MODULE.L_2': 'Talab va Taklif Dinamikasi',
        'MODULE.L_3': 'Bozor Tuzilmalari',
        'MODULE.L_4': 'Jahon Savdosi va Forex',
        'MODULE.R_TITLE': 'Kasbiy Ingliz Tili',
        'MODULE.R_1': 'Ommaviy Nutq',
        'MODULE.R_2': 'Debat va Muzokaralar',
        'MODULE.R_3': 'Biznes Yozishmalari',
        'MODULE.R_4': 'G\'oyalarni Taqdim Etish',

        // Journey
        'JOURNEY.TAG': 'SAYOHAT XARITASI',
        'JOURNEY.TITLE': 'Mahorat Sari Yo\'l',
        'JOURNEY.SUBTITLE': 'Muvaffaqiyatga erishish uchun qadam-baqadam ishlab chiqilgan reja',

        // Curriculum
        'CURRICULUM.TAG': 'O\'QUV MODULLARI',
        'CURRICULUM.TITLE': 'Eksklyuziv Kurs Materiali',

        // Tools
        'TOOLS.TAG': 'O\'QUV VOSITALARI',
        'TOOLS.TITLE': 'Ilg\'or Instrumentlar',
        'TOOLS.TT_1': 'SUN\'IY INTELLEKT BAHOSI',
        'TOOLS.TD_1': 'Ilg\'or algoritmlar real vaqt rejimida bilimlarni avtomatik baholaydi.',
        'TOOLS.TT_2': 'INTERAKTIV TESTLAR',
        'TOOLS.TD_2': 'Muloqot malakasi va bilimlarni tekshiruvchi qiziqarli uslublar.',
        'TOOLS.TT_3': 'SMART KUZATUV',
        'TOOLS.TD_3': 'Maqsad sari qadamlaringizni kuzatib boruvchi moslashuvchan tizim.',
        'TOOLS.TT_4': 'JAMOAVIY FIKRLAR',
        'TOOLS.TD_4': 'Tengdoshlar bilan fikr almashish orqali hamkorlikda o\'sish tizimi.',

        // Assessment
        'ASSESSMENT.TAG': 'NATIJADORLIK KO\'RSATKICHLARI',
        'ASSESSMENT.TITLE': 'Baholash va Tahlil',
        'ASSESSMENT.SUBTITLE': 'Malakangiz o\'sishini kuzatish uchun ma\'lumotlarga asoslangan keng qamrovli tahlillar.',
        'ASSESSMENT.LBL_1': 'Til Aniqligi',
        'ASSESSMENT.LBL_2': 'Iqtisodiy Nazariya',
        'ASSESSMENT.LBL_3': 'Tanqidiy Fikrlash',
        'ASSESSMENT.LBL_4': 'Taqdimot Malakasi',
        'ASSESSMENT.LBL_5': 'Jamoaviy Hamkorlik',

        // CTA
        'CTA.TAG': 'SAYOHATINGIZNI BOSHLANG',
        'CTA.TITLE': 'O\'z <span class="gradient-text">Kelajagingizni</span> O\'zgartirishga Tayyormisiz?',
        'CTA.SUBTITLE': 'Bizning innovatsion platformamiz orqali iqtisod va kasbiy ingliz tilini mukammal egallayotgan minglab talabalarga qo\'shiling.',
        'CTA.BTN': 'Bepul Hisob Ochish',

        // Footer
        'FOOTER.DESC': 'Iqtisodiyot va kasbiy muloqotni bir vaqtning o\'zida mukammal egallash uchun yetakchi platforma.',
        'FOOTER.PRODUCTS': 'Mahsulotlar',
        'FOOTER.RESOURCES': 'Resurslar',
        'FOOTER.LEGAL': 'Huquqiy',
        'FOOTER.COPYRIGHT': '© 2026 EconEnglish. Barcha huquqlar himoyalangan.',

        // Student Layout
        'STUDENT.NAV.DASHBOARD': 'BOSHQARUV',
        'STUDENT.NAV.COURSES': 'KURSLAR',
        'STUDENT.NAV.PROFILE': 'PROFIL',
        'STUDENT.DEFAULT_NAME': 'Talaba',

        // Student Dashboard
        'STUDENT.DASHBOARD.SUBTITLE': 'Bugun ham o\'rganishda davom eting',
        'STUDENT.STAT.MY_COURSES': 'Kurslarim',
        'STUDENT.STAT.COMPLETED': 'Yakunlangan',
        'STUDENT.STAT.ASSIGNMENTS': 'Topshiriqlar',
        'STUDENT.STAT.AVG_SCORE': 'O\'rtacha ball',
        'STUDENT.DASHBOARD.ACTIVE_COURSES': 'Faol kurslar',
        'STUDENT.DASHBOARD.SEE_ALL': 'Barchasini ko\'rish →',
        'STUDENT.DASHBOARD.NO_COURSES': 'Hali hech qanday kursga yozilmagansiz.',
        'STUDENT.DASHBOARD.GO_COURSES': 'Kurslarga o\'tish',
        'STUDENT.DASHBOARD.RECENT_ATTEMPTS': 'So\'nggi topshiriqlar',
        'STUDENT.DASHBOARD.IN_PROGRESS': 'Jarayonda',

        // Student Courses
        'STUDENT.COURSES.TITLE': 'Kurslar',
        'STUDENT.COURSES.SUBTITLE': 'Barcha modullar va o\'quv resurslari',
        'STUDENT.LOADING': 'Yuklanmoqda...',
        'STUDENT.COURSES.STAT_TOTAL': 'Jami modullar',
        'STUDENT.COURSES.STAT_ENROLLED': 'Ro\'yxatdan o\'tilgan',
        'STUDENT.COURSES.STAT_COMPLETED': 'Yakunlangan',
        'STUDENT.COURSES.EMPTY': 'Hozircha modullar mavjud emas.',
        'STUDENT.COURSES.BADGE_COMPLETE': '✓ Yakunlangan',
        'STUDENT.COURSES.LESSON_UNIT': 'dars',
        'STUDENT.COURSES.BTN_CONTINUE': 'Davom etish',
        'STUDENT.COURSES.BTN_START': 'Boshlash',
        'STUDENT.COURSES.ENROLLING': 'Ro\'yxatdan o\'tilmoqda...',
        'STUDENT.COURSES.BTN_ENROLL': '+ Ro\'yxatdan o\'tish',
        'STUDENT.COURSES.TOAST_SUCCESS': 'kursiga muvaffaqiyatli ro\'yxatdan o\'tdingiz!',
        'STUDENT.COURSES.TOAST_ERROR': 'Ro\'yxatdan o\'tishda xatolik!',

        // Student Module Lessons
        'STUDENT.BACK': '← Orqaga',
        'STUDENT.LESSONS.TITLE': 'Darslar',
        'STUDENT.LESSONS.EMPTY': 'Hozircha darslar mavjud emas.',
        'STUDENT.LESSONS.STAGE_UNIT': 'bosqich',
        'STUDENT.LESSONS.TASK_UNIT': 'topshiriq',

        // Student Lesson (bosqichlar/topshiriqlar sahifasi)
        'STUDENT.LESSON.DEFAULT_TITLE': 'Dars',
        'STUDENT.LESSON.STAGES_SECTION': 'Bosqichlar',
        'STUDENT.LESSON.TASKS_SECTION': 'Topshiriqlar',
        'STUDENT.LESSON.TASK_UNIT': 'topshiriq',
        'STUDENT.LESSON.DONE_SUFFIX': 'bajarildi',
        'STUDENT.LESSON.STATUS_DONE': 'Bajarildi',
        'STUDENT.LESSON.STATUS_IN_PROGRESS': 'Davom etmoqda',
        'STUDENT.LESSON.STATUS_NOT_STARTED': 'Boshlanmagan',
        'STUDENT.LESSON.POINTS_UNIT': 'ball',
        'STUDENT.LESSON.EMPTY': 'Hozircha kontent mavjud emas.',
        'STUDENT.LESSON.BTN_VIEW': 'Ko\'rish',
        'STUDENT.LESSON.BTN_CONTINUE': 'Davom et',
        'STUDENT.LESSON.BTN_START': 'Boshlash',

        // Student Assignment
        'STUDENT.ASSIGNMENT.DEFAULT_TITLE': 'Topshiriq',
        'STUDENT.ASSIGNMENT.LOAD_ERROR': 'Topshiriqni yuklashda xatolik.',
        'STUDENT.ASSIGNMENT.META_POINTS': 'Ball',
        'STUDENT.ASSIGNMENT.META_TIME': 'Vaqt',
        'STUDENT.ASSIGNMENT.META_QUESTIONS': 'Savollar',
        'STUDENT.ASSIGNMENT.BTN_START': 'Boshlash →',
        'STUDENT.ASSIGNMENT.ANSWERED_SUFFIX': 'javoblandi',
        'STUDENT.ASSIGNMENT.MATCH_HINT': 'To\'g\'ri juftlikni tanlang:',
        'STUDENT.ASSIGNMENT.BLANK_PREFIX': 'Bo\'sh',
        'STUDENT.ASSIGNMENT.ANSWER_PLACEHOLDER': 'Javob...',
        'STUDENT.ASSIGNMENT.TEXT_PLACEHOLDER': 'Javobingizni yozing...',
        'STUDENT.ASSIGNMENT.ESSAY_PLACEHOLDER': 'Essay yozing...',
        'STUDENT.ASSIGNMENT.RUBRIC_HINT': 'Baholash mezoni:',
        'STUDENT.ASSIGNMENT.WORDS_UNIT': 'so\'z',
        'STUDENT.ASSIGNMENT.WORDS_MAX': 'maks.',
        'STUDENT.ASSIGNMENT.READ_DONE': '✓ O\'qildi',
        'STUDENT.ASSIGNMENT.READ_BTN': 'O\'qib bo\'ldim',
        'STUDENT.ASSIGNMENT.VIDEO_WATCHED_PCT': '% ko\'rildi',
        'STUDENT.ASSIGNMENT.VIDEO_WATCHED': '✓ Ko\'rildi',
        'STUDENT.ASSIGNMENT.VIDEO_WATCH_BTN': '✓ Ko\'rdim',
        'STUDENT.ASSIGNMENT.GOAL_PLACEHOLDER': 'Maqsadingizni yozing...',
        'STUDENT.ASSIGNMENT.TASK_PLACEHOLDER': 'Vazifa',
        'STUDENT.ASSIGNMENT.SUBMIT': 'Topshiriqni yakunlash',
        'STUDENT.ASSIGNMENT.SUBMITTING': 'Yuborilmoqda...',
        'STUDENT.ASSIGNMENT.RESULT_PASS': 'Bajarildi!',
        'STUDENT.ASSIGNMENT.RESULT_FAIL': 'Qayta urinib ko\'ring',
        'STUDENT.ASSIGNMENT.PASS_STATUS': 'O\'tdi ✓',
        'STUDENT.ASSIGNMENT.FAIL_STATUS': 'Kechiktirildi ✗',
        'STUDENT.ASSIGNMENT.PASS_THRESHOLD': '(60% kerak)',
        'STUDENT.ASSIGNMENT.DONE_BADGE': '✓ Topshiriq yakunlandi',
        'STUDENT.ASSIGNMENT.BACK_BTN': '← Orqaga',
        'STUDENT.ASSIGNMENT.VIEW_ANSWERS': 'Javoblarni ko\'rish',
        'STUDENT.ASSIGNMENT.RETRY': 'Qayta urinish →',
        'STUDENT.ASSIGNMENT.AI_GRADING': 'AI baholayapti...',
        'STUDENT.ASSIGNMENT.RETURN_TO_RESULT': '← Natijaga qaytish'
    }
};

@Injectable({
    providedIn: 'root'
})
export class TranslationService {
    private currentLangSignal = signal<LangCode>('uz'); // Default is UZ as requested by standard UI or 'en'
    public currentLang = this.currentLangSignal.asReadonly();

    constructor() {
        const savedLang = localStorage.getItem('lang') as LangCode;
        if (savedLang === 'uz' || savedLang === 'en') {
            this.currentLangSignal.set(savedLang);
        } else {
            this.currentLangSignal.set('en');
        }
    }

    setLanguage(lang: LangCode) {
        this.currentLangSignal.set(lang);
        localStorage.setItem('lang', lang);
    }

    translate(key: string): string {
        const lang = this.currentLangSignal();
        return TRANSLATIONS[lang]?.[key] || key;
    }
}
