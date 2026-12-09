import type { IconName } from '@/design-system';

/**
 * DQA services catalogue: the six services of the office and their sub-services, taken from the
 * requirements document "المطلوب لعمل تطبيق موبايل محاسبي.pdf" (section "ثانياً: خدماتنا").
 * Each service is one question tree in that document: its "المسارات" (paths) are the
 * sub-services below. Path 3 of company formation lists six registers / licences, which are its
 * own sub-services (third level).
 *
 * Card copy (category label, description) follows the approved designs (references 12, 13, 17).
 * This is product content, not API data: no service catalogue endpoint exists yet. The questions
 * and answers of each path are not part of this catalogue (they come in a later step).
 */

export type SubService = {
  /** URL-safe id, unique among its siblings. */
  id: string;
  /** Title on the sub-services screen (reference 17). */
  title: string;
  /** Wording of the inline row under an expanded service (reference 13), when it differs from `title`. */
  listTitle?: string;
  description: string;
  icon: IconName;
  /** Further sub-services (e.g. the registers under "licences and registers"). */
  children?: readonly SubService[];
};

export type Service = {
  id: string;
  /** Small orange label above the title ("خدمات قانونية"). */
  category: string;
  title: string;
  description: string;
  icon: IconName;
  /** Heading above the inline sub-services of the expanded card ("الخدمات الفرعية لتأسيس الشركات:"). */
  subServicesHeading: string;
  /** Call to action that closes this service's tree in the document. */
  bookingAction: string;
  /** Extra words matched by the search fields. */
  keywords: string;
  subServices: readonly SubService[];
};

/** Hero text of the sub-services screen (reference 17), shared by every service. */
export const SUB_SERVICES_INTRO = 'اختر الخدمة الفرعية المناسبة لوضع شركتك وسنوجّهك عبر الأسئلة اللازمة للوصول للتوصية الدقيقة.';

export const SERVICE_CATALOG: readonly Service[] = [
  {
    id: 'company-formation',
    category: 'خدمات قانونية',
    title: 'تأسيس الشركات والتعديلات القانونية',
    description: 'نساعدك في تأسيس شركتك واستكمال الإجراءات والتعديلات القانونية اللازمة.',
    icon: 'corporate_fare',
    subServicesHeading: 'الخدمات الفرعية لتأسيس الشركات:',
    bookingAction: 'احجز مع مكتب دقة',
    keywords: 'تأسيس شركة سجل تجاري تعديل قانوني بطاقة ضريبية مقر',
    subServices: [
      {
        id: 'new-company',
        title: 'تأسيس شركة جديدة من الصفر',
        description: 'تحديد الكيان القانوني الأنسب، شروط المقر، والاستعلام الأمني خطوة بخطوة.',
        icon: 'rocket_launch',
      },
      {
        id: 'amend-company',
        title: 'تعديل شركة قائمة',
        listTitle: 'تعديل عقد شركة قائمة / إضافة نشاط / زيادة رأس مال / تغيير مديرين',
        description: 'إضافة نشاط، دخول أو خروج شريك، زيادة رأس المال، أو تغيير المقر والمديرين.',
        icon: 'edit_document',
      },
      {
        id: 'licenses-registers',
        title: 'استخراج تراخيص وسجلات خاصة بعد التأسيس',
        description: 'سجل المستوردين والمصدرين، بطاقة الاحتياجات، السجل الصناعي، سجل 14، والـ E-Token.',
        icon: 'verified',
        children: [
          {
            id: 'importers-register',
            title: 'سجل المستوردين',
            description: 'للاستيراد بغرض الاتجار (قانون 7 لسنة 2017).',
            icon: 'local_shipping',
          },
          {
            id: 'needs-card',
            title: 'بطاقة الاحتياجات',
            description: 'للمصانع والمنشآت التي تستورد مستلزمات إنتاجها فقط.',
            icon: 'factory',
          },
          {
            id: 'exporters-register',
            title: 'سجل المصدرين',
            description: 'القيد في سجل المصدرين للمنشآت الفردية والشركات.',
            icon: 'trending_up',
          },
          {
            id: 'industrial-register',
            title: 'السجل الصناعي ورخصة التشغيل',
            description: 'من هيئة التنمية الصناعية، للمنشآت الفردية والشركات.',
            icon: 'engineering',
          },
          {
            id: 'agents-register',
            title: 'سجل الوكلاء والوسطاء التجاريين (سجل س ١٤)',
            description: 'قيد الوكلاء والوسطاء التجاريين للمنشآت الفردية والشركات.',
            icon: 'handshake',
          },
          {
            id: 'e-signature',
            title: 'التوقيع الإلكتروني (E-Token) والفاتورة الإلكترونية',
            description: 'إصدار الختم الإلكتروني وتفعيل الحساب على بوابة الضرائب.',
            icon: 'draw',
          },
        ],
      },
    ],
  },
  {
    id: 'tax-inspection',
    category: 'خدمات ضريبية',
    title: 'الفحص الضريبي',
    description: 'نراجع موقف شركتك الضريبي ونساعدك على الاستعداد للفحص والتعامل مع الالتزامات.',
    icon: 'fact_check',
    subServicesHeading: 'الخدمات الفرعية للفحص الضريبي:',
    bookingAction: 'احجز جلسة فحص عاجلة مع مكتب دقة',
    keywords: 'ضريبة ضرائب فحص دخل قيمة مضافة مرتبات كسب عمل دمغة خصم تحصيل نموذج 41 19 15',
    subServices: [
      {
        id: 'income-tax',
        title: 'فحص ضريبة الدخل',
        listTitle: 'فحص ضريبة الدخل (أرباح تجارية وصناعية / مهن حرة)',
        description: 'أرباح تجارية وصناعية ومهن حرة: الشركات، المنشآت الفردية، والتجارة الإلكترونية.',
        icon: 'request_quote',
      },
      {
        id: 'vat',
        title: 'فحص ضريبة القيمة المضافة (VAT)',
        description: 'السلع والخدمات الخاضعة، ضريبة الجدول، والإعلانات الممولة على المنصات الأجنبية.',
        icon: 'receipt_long',
      },
      {
        id: 'payroll-tax',
        title: 'فحص ضريبة المرتبات (كسب العمل)',
        description: 'الرواتب والحوافز والمكافآت والعمولات ومكافآت أعضاء مجلس الإدارة.',
        icon: 'payments',
      },
      {
        id: 'stamp-tax',
        title: 'فحص ضريبة الدمغة',
        description: 'التسهيلات والقروض البنكية، صرفيات الجهات الحكومية، وثائق التأمين، والعقود.',
        icon: 'approval',
      },
      {
        id: 'withholding-tax',
        title: 'فحص الخصم والتحصيل تحت حساب الضريبة (نموذج ٤١)',
        description: 'تعاملات الشراء والمقاولات والخدمات، أتعاب المهن الحرة، والعمولات والسمسرة.',
        icon: 'price_check',
      },
    ],
  },
  {
    id: 'financial-statements',
    category: 'خدمات محاسبية',
    title: 'إعداد ومراجعة الميزانيات',
    description: 'إعداد ومراجعة القوائم المالية لمساعدتك على فهم الوضع المالي لشركتك.',
    icon: 'account_balance',
    subServicesHeading: 'الخدمات الفرعية لإعداد ومراجعة الميزانيات:',
    bookingAction: 'اطلب إعداد ومراجعة ميزانيتك الآن مع مكتب دقة',
    keywords: 'ميزانية قوائم مالية مراجعة محاسبة قرض بنك مناقصات مقاولين شركاء أرباح رأس مال',
    subServices: [
      {
        id: 'tax-statements',
        title: 'ميزانية بغرض تقديمها للضرائب',
        description: 'تقديمها لمصلحة الضرائب مع الإقرار الضريبي السنوي.',
        icon: 'account_balance',
      },
      {
        id: 'bank-financing',
        title: 'ميزانية بغرض الحصول على تمويل أو قرض بنكي',
        description: 'تقديمها للبنك للحصول على قرض أو تسهيل ائتماني أو فتح اعتمادات.',
        icon: 'savings',
      },
      {
        id: 'tenders-contractors',
        title: 'ميزانية لدخول مناقصات أو اتحاد المقاولين',
        description: 'دخول مناقصات حكومية أو خاصة، أو تصنيف اتحاد المقاولين.',
        icon: 'construction',
      },
      {
        id: 'partners-valuation',
        title: 'تقييم للشركاء / زيادة رأس مال / توزيع أرباح',
        description: 'تقييم الشركة للشركاء، توزيع الأرباح، زيادة رأس المال، أو فض الشراكة.',
        icon: 'groups',
      },
    ],
  },
  {
    id: 'tax-returns',
    category: 'خدمات ضريبية',
    title: 'الإقرارات الضريبية',
    description: 'إعداد ومراجعة الإقرارات الضريبية ومساعدتك في تقديمها وفق المتطلبات.',
    icon: 'receipt_long',
    subServicesHeading: 'الخدمات الفرعية للإقرارات الضريبية:',
    bookingAction: 'اطلب إعداد وتقديم إقرارك الضريبي الآن مع مكتب دقة',
    keywords: 'إقرار ضريبي قيمة مضافة دخل مرتبات كسب عمل خصم تحصيل نموذج 41 SAP E-Tax',
    subServices: [
      {
        id: 'vat-return',
        title: 'إقرار ضريبة القيمة المضافة (الشهري)',
        description: 'مطابقة الفواتير الإلكترونية ورفع الإقرار على منظومة SAP أو E-Tax.',
        icon: 'receipt_long',
      },
      {
        id: 'income-tax-return',
        title: 'إقرار ضريبة الدخل (السنوي)',
        description: 'للمنشآت الفردية والمهن الحرة وشركات الأموال وشركات الأشخاص.',
        icon: 'request_quote',
      },
      {
        id: 'payroll-return',
        title: 'ضريبة المرتبات وكسب العمل',
        listTitle: 'ضريبة المرتبات وكسب العمل (ومنظومة توحيد أسس ومعايير الأجور والمرتبات)',
        description: 'منظومة توحيد أسس ومعايير الأجور والمرتبات، السداد الشهري، والإقرارات الربع سنوية والسنوية.',
        icon: 'payments',
      },
      {
        id: 'withholding-return',
        title: 'إقرار الخصم والتحصيل تحت حساب الضريبة (نموذج ٤١)',
        description: 'الإقرار الربع سنوي للخصم من الموردين ومقدمي الخدمات.',
        icon: 'price_check',
      },
    ],
  },
  {
    id: 'monthly-obligations',
    category: 'خدمات محاسبية',
    title: 'الالتزامات الشهرية والإدارة المحاسبية',
    description: 'متابعة العمليات والالتزامات المحاسبية الشهرية وتنظيم الحسابات.',
    icon: 'calculate',
    subServicesHeading: 'الخدمات الفرعية للالتزامات الشهرية:',
    bookingAction: 'احصل على عرض سعر لباقة الالتزامات الشهرية من مكتب دقة',
    keywords: 'التزامات شهرية إدارة محاسبية باقة دفاتر فواتير محاسب تجارة إلكترونية مطاعم',
    subServices: [
      {
        id: 'trade-industry',
        title: 'نشاط تجاري أو صناعي أو استيراد وتصدير',
        description: 'باقات الإدارة الشهرية حسب متوسط عدد فواتير البيع والشراء.',
        icon: 'inventory_2',
      },
      {
        id: 'services-contracting',
        title: 'نشاط خدمي / استشاري / مقاولات / برمجيات',
        description: 'تعاملات مع شركات القطاع الخاص (B2B) أو مستخلصات مع جهات حكومية.',
        icon: 'business_center',
      },
      {
        id: 'ecommerce-retail',
        title: 'تجارة إلكترونية / مطاعم وكافيهات / بيع بالتجزئة (B2C)',
        description: 'بيع بالتجزئة للمستهلك النهائي: نقاط البيع (POS) والمتجر الإلكتروني ومنظومة الإيصال الإلكتروني.',
        icon: 'point_of_sale',
      },
    ],
  },
  {
    id: 'social-insurance',
    category: 'خدمات التأمينات',
    title: 'التأمينات الاجتماعية ومكتب العمل',
    description: 'مساعدتك في متابعة ملفات التأمينات الاجتماعية وإجراءات مكتب العمل.',
    icon: 'health_and_safety',
    subServicesHeading: 'الخدمات الفرعية للتأمينات ومكتب العمل:',
    bookingAction: 'اطلب إدارة ملف التأمينات ومكتب العمل الآن مع مكتب دقة',
    keywords: 'تأمينات اجتماعية مكتب العمل ملف تأميني عاملين مقاولات لائحة جزاءات',
    subServices: [
      {
        id: 'new-insurance-file',
        title: 'تأسيس وفتح ملف تأميني جديد',
        description: 'منشأة + صاحب عمل + عاملين.',
        icon: 'person_add',
      },
      {
        id: 'manage-insurance-file',
        title: 'إدارة ملف تأميني قائم',
        description: 'تعيين موظفين، استقالات، إقرارات سنوية، وتفعيل الخدمات الإلكترونية.',
        icon: 'manage_accounts',
      },
      {
        id: 'insurance-issues',
        title: 'حل مشكلات التأمينات',
        description: 'مديونيات، فوائد تأخير، تفتيش تأميني، أو منازعات.',
        icon: 'report',
      },
      {
        id: 'contracting-insurance',
        title: 'تأمينات المقاولات والتوريدات والعمالة غير المنتظمة',
        description: 'للمقاولين: نسب الأجور الخاضعة للتأمين حسب طبيعة أعمال المقاولة.',
        icon: 'engineering',
      },
      {
        id: 'labor-office',
        title: 'إجراءات مكتب العمل',
        description: 'لائحة الجزاءات، عقود العمل، وتفتيش العمل.',
        icon: 'gavel',
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Quick health check (document section "أولاً: أسئلة عامة"): one question whose answers lead
// to the relevant service tree (screen: src/app/services/health-check.tsx).
// ---------------------------------------------------------------------------

export type HealthCheckTarget =
  /** Opens this service's sub-services, exactly as its Home card does (reference 17). */
  | { kind: 'service'; serviceId: string }
  /** "زرار طوارئ يكلمني فوراً": immediate contact with the office, not a service tree. */
  | { kind: 'emergency' };

export type HealthCheckAnswer = { id: string; label: string; description: string; icon: IconName; target: HealthCheckTarget };

/** Copy of the health check screen (references 14 and 16). */
export const HEALTH_CHECK_TREE = {
  id: 'quick-health-check',
  title: 'الفحص الصحي السريع',
  badge: '30 ثانية فقط',
  heroTitle: 'خلينا نطمن على شركتك',
  heroText: 'جاوب على كام سؤال بسيط علشان نحدد وضع شركتك ونوجّهك للخدمة المناسبة.',
  question: 'إيه وضعك الحالي؟',
  questionHint: 'اختار الوصف الأقرب لحالة شركتك علشان نقدر نوجّهك للحل المناسب.',
  step: { label: 'الخطوة 1', caption: 'تحديد وضع شركتك' },
  emergencyStep: { label: 'حالة عاجلة', caption: 'تواصل فوري مع فريق دقة' },
  emergency: {
    eyebrow: 'استجابة سريعة بدون أسئلة إضافية',
    text: 'فريق دقة جاهز يساعدك في فهم الإخطار وتحديد الخطوة المناسبة.',
    action: 'خلّي فريق دقة يكلمني فوراً',
  },
  answers: [
    {
      id: 'starting-project',
      label: 'لسه ببدأ فكرة مشروع ومحتار أأسس إزاي',
      description: 'محتاج أعرف أبدأ شركتي بشكل قانوني وسليم.',
      icon: 'rocket_launch',
      // "تحوله أوتوماتيك لشجرة التأسيس"
      target: { kind: 'service', serviceId: 'company-formation' },
    },
    {
      id: 'running-company',
      label: 'عندي شركة شغالة بس قلقان من الغرامات والفحص',
      description: 'عايز أطمن على الالتزامات الشهرية والموقف الضريبي لشركتي.',
      icon: 'corporate_fare',
      // "تحوله أوتوماتيك لشجرة الالتزامات الشهرية والفحص"
      target: { kind: 'service', serviceId: 'monthly-obligations' },
    },
    {
      id: 'authority-notice',
      label: 'جالي إخطار من الضرائب أو التأمينات ومش عارف أتصرف',
      description: 'محتاج مساعدة سريعة من فريق دقة للتعامل مع الإخطار.',
      icon: 'notification_important',
      // "تطلعله زرار طوارئ يكلمني فوراً"
      target: { kind: 'emergency' },
    },
  ],
} as const satisfies { answers: readonly HealthCheckAnswer[] } & Record<string, unknown>;

// ---------------------------------------------------------------------------
// Lookups
// ---------------------------------------------------------------------------

export function getService(serviceId: string): Service | undefined {
  return SERVICE_CATALOG.find((service) => service.id === serviceId);
}

/** Resolves a sub-service by its id path under a service (e.g. ['licenses-registers', 'needs-card']). */
export function getSubService(service: Service, path: readonly string[]): SubService | undefined {
  let level: readonly SubService[] | undefined = service.subServices;
  let node: SubService | undefined;
  for (const id of path) {
    node = level?.find((item) => item.id === id);
    if (!node) return undefined;
    level = node.children;
  }
  return node;
}
