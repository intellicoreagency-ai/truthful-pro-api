// Customer email wording, one complete message per app language (ar, en, ru, zh, fr, ur). Placeholders: {n} number, {amt} amount, {code} code.
export type Lang = 'ar' | 'en' | 'ru' | 'zh' | 'fr' | 'ur'
export const RTL: ReadonlySet<string> = new Set(['ar', 'ur'])

type Msg = { s: string; t: string; b: string }
export type Copy = {
  welcome: Msg & { btn: string }
  confirmed: { s: string; t: string; lead: string; steps: [string, string, string, string]; btn: string }
  code: Msg
  received: Msg
  docs: Msg
  review: Msg & { btn: string }
  done: Msg & { btn: string }
  invoice: { s: string; t: string; pay: string; gov: string; req: string; inv: string; amt: string; test: string }
  reminder: Msg & { btn: string }
}

export const COPY: Record<Lang, Copy> = {
  ar: {
    welcome: { s: 'مرحباً بك في تروثفل · أكّد بريدك لتبدأ', t: 'مرحباً بك في تروثفل', b: 'حسابك جاهز تقريباً. أكّد بريدك الإلكتروني بضغطة واحدة لتتابع معاملاتك خطوة بخطوة، وتصلك كل التحديثات المهمة أولاً بأول.', btn: 'أكّد بريدي وابدأ' },
    confirmed: { s: 'تم تأكيد بريدك الإلكتروني', t: 'تم تأكيد بريدك الإلكتروني', lead: 'أصبح حسابك جاهزاً. هذه خطواتك:', steps: ['افتح التطبيق واختر الخدمة التي تحتاجها.', 'أدخل بياناتك وارفع المستندات المطلوبة (جواز أو هوية أو غيرها).', 'نراجع طلبك ونتابع المعاملة مع الجهات الحكومية.', 'نخبرك بكل مرحلة هنا وفي التطبيق، وتصلك الفاتورة على بريدك.'], btn: 'افتح التطبيق' },
    code: { s: 'رمز التحقق {code}', t: 'رمز التحقق', b: 'أدخل هذا الرمز في التطبيق لتعيين كلمة مرور جديدة. صالح لمدة 10 دقائق. إن لم تطلبه فتجاهل هذه الرسالة.' },
    received: { s: 'استلمنا طلبك', t: 'استلمنا طلبك', b: 'سيراجع فريقنا طلبك ويخبرك بالخطوة التالية. يمكنك متابعة الحالة في التطبيق.' },
    docs: { s: 'مستندات مطلوبة لطلبك', t: 'نحتاج مستندات إضافية', b: 'لمتابعة طلبك نحتاج المستندات التالية. ارفعها من التطبيق.' },
    review: { s: 'طلبك قيد المراجعة', t: 'نراجع طلبك الآن', b: 'تم استلام مستنداتك بنجاح، ويعمل فريقنا على متابعة معاملتك مع الجهات الحكومية المختصة.', btn: 'متابعة حالة الطلب' },
    done: { s: 'تم إنجاز معاملتك', t: 'اكتملت معاملتك بنجاح', b: 'يسعدنا إبلاغك بأن طلبك قد تم إنجازه بالكامل. يمكنك عرض المستندات النهائية وتحميلها من التطبيق.', btn: 'عرض وتحميل المستندات' },
    invoice: { s: 'فاتورة {n}', t: 'فاتورة أتعاب الشركة', pay: 'الدفع مقدماً بالتحويل البنكي أو نقداً.', gov: 'الرسوم الحكومية تُدفع مباشرة للجهة عبر رابطها الرسمي ولا تشملها هذه الفاتورة. تجد الفاتورة الكاملة في التطبيق.', req: 'الطلب', inv: 'رقم الفاتورة', amt: 'المبلغ المستحق', test: 'نسخة تجريبية' },
    reminder: { s: 'تذكير بفاتورة الأتعاب {n}', t: 'تذكير بفاتورة أتعاب الشركة', b: 'نذكّرك بأن الفاتورة رقم {n} بقيمة {amt} لا تزال بانتظار السداد لنبدأ أو نواصل متابعة معاملتك.', btn: 'عرض الفاتورة وسدادها' },
  },
  en: {
    welcome: { s: 'Welcome to Truthful · confirm your email to get started', t: 'Welcome to Truthful', b: 'Your account is almost ready. Confirm your email with one tap to follow your transactions step by step and get every important update first.', btn: 'Confirm my email' },
    confirmed: { s: 'Your email is confirmed', t: 'Your email is confirmed', lead: 'Your account is ready. Here is what happens next:', steps: ['Open the app and choose the service you need.', 'Enter your details and upload the required documents (passport, ID, etc.).', 'We review your request and follow the transaction with the authorities.', 'We update you at every stage here and in the app, and your invoice arrives by email.'], btn: 'Open the app' },
    code: { s: 'Your code {code}', t: 'Your verification code', b: 'Enter this code in the app to set a new password. Valid for 10 minutes. If you did not ask for it, ignore this email.' },
    received: { s: 'We received your request', t: 'We received your request', b: 'Our team will review your request and tell you the next step. You can follow the status in the app.' },
    docs: { s: 'Documents needed for your request', t: 'We need more documents', b: 'To continue your request we need the documents below. Upload them in the app.' },
    review: { s: 'Your request is under review', t: 'Your request is under review', b: 'We have received your documents and our specialists are following up on your transaction with the relevant authorities.', btn: 'Track request' },
    done: { s: 'Your transaction is complete', t: 'Your transaction is complete', b: 'We are pleased to confirm that your request has been completed. You can view and download your final documents in the app.', btn: 'View & download documents' },
    invoice: { s: 'Invoice {n}', t: 'Invoice for the Company fee', pay: 'Payable in advance by bank transfer or cash.', gov: 'Government fees are paid directly to the authority through its official link and are not part of this invoice. The full invoice is in the app.', req: 'Request', inv: 'Invoice', amt: 'Amount due', test: 'TEST COPY' },
    reminder: { s: 'Reminder: invoice {n}', t: 'Company fee invoice reminder', b: 'A friendly reminder that invoice {n} for {amt} is still pending payment so we can start or continue your transaction.', btn: 'View & pay invoice' },
  },
  ru: {
    welcome: { s: 'Добро пожаловать в Truthful · подтвердите почту', t: 'Добро пожаловать в Truthful', b: 'Ваш аккаунт почти готов. Подтвердите почту одним нажатием, чтобы следить за оформлением шаг за шагом и первым получать важные обновления.', btn: 'Подтвердить почту' },
    confirmed: { s: 'Ваша почта подтверждена', t: 'Ваша почта подтверждена', lead: 'Ваш аккаунт готов. Что дальше:', steps: ['Откройте приложение и выберите нужную услугу.', 'Введите данные и загрузите необходимые документы (паспорт, удостоверение и т. д.).', 'Мы проверим вашу заявку и будем вести оформление в государственных органах.', 'Мы сообщаем о каждом этапе здесь и в приложении, а счёт придёт на вашу почту.'], btn: 'Открыть приложение' },
    code: { s: 'Ваш код {code}', t: 'Код подтверждения', b: 'Введите этот код в приложении, чтобы задать новый пароль. Действует 10 минут. Если вы его не запрашивали, проигнорируйте письмо.' },
    received: { s: 'Мы получили вашу заявку', t: 'Мы получили вашу заявку', b: 'Наша команда проверит заявку и сообщит о следующем шаге. Следить за статусом можно в приложении.' },
    docs: { s: 'Нужны документы по вашей заявке', t: 'Нужны дополнительные документы', b: 'Чтобы продолжить работу, нам нужны документы из списка ниже. Загрузите их в приложении.' },
    review: { s: 'Ваша заявка на рассмотрении', t: 'Мы рассматриваем вашу заявку', b: 'Документы получены, и наши специалисты ведут ваше дело в соответствующих государственных органах.', btn: 'Отследить заявку' },
    done: { s: 'Ваша заявка выполнена', t: 'Ваша заявка успешно выполнена', b: 'С радостью сообщаем, что ваша заявка полностью выполнена. Итоговые документы можно открыть и скачать в приложении.', btn: 'Открыть документы' },
    invoice: { s: 'Счёт {n}', t: 'Счёт за услуги компании', pay: 'Оплата вперёд банковским переводом или наличными.', gov: 'Государственные сборы оплачиваются напрямую органу по его официальной ссылке и в этот счёт не входят. Полный счёт — в приложении.', req: 'Заявка', inv: 'Счёт №', amt: 'К оплате', test: 'ТЕСТОВАЯ КОПИЯ' },
    reminder: { s: 'Напоминание: счёт {n}', t: 'Напоминание о счёте компании', b: 'Напоминаем, что счёт {n} на сумму {amt} ещё не оплачен. После оплаты мы начнём или продолжим оформление.', btn: 'Открыть счёт и оплатить' },
  },
  zh: {
    welcome: { s: '欢迎来到 Truthful · 请确认您的邮箱', t: '欢迎来到 Truthful', b: '您的账户即将就绪。一键确认邮箱，即可逐步跟进办理进度，并第一时间收到重要通知。', btn: '确认我的邮箱' },
    confirmed: { s: '您的邮箱已确认', t: '您的邮箱已确认', lead: '您的账户已就绪。接下来的步骤：', steps: ['打开应用，选择您需要的服务。', '填写资料并上传所需文件（护照、身份证等）。', '我们审核您的申请，并向政府部门跟进办理。', '我们会在此处和应用内通知您每个阶段，发票将发送到您的邮箱。'], btn: '打开应用' },
    code: { s: '您的验证码 {code}', t: '验证码', b: '请在应用中输入此验证码以设置新密码，10 分钟内有效。如非您本人操作，请忽略此邮件。' },
    received: { s: '我们已收到您的申请', t: '我们已收到您的申请', b: '我们的团队将审核您的申请并告知下一步。您可以在应用中查看进度。' },
    docs: { s: '您的申请需要补充文件', t: '需要补充文件', b: '为继续办理，我们需要以下文件。请在应用中上传。' },
    review: { s: '您的申请正在审核中', t: '我们正在审核您的申请', b: '我们已收到您的文件，专员正在向相关政府部门跟进您的业务。', btn: '查看进度' },
    done: { s: '您的业务已办理完成', t: '您的业务已成功办理', b: '很高兴通知您，您的申请已全部办理完成。您可以在应用中查看并下载最终文件。', btn: '查看并下载文件' },
    invoice: { s: '发票 {n}', t: '公司服务费发票', pay: '请提前通过银行转账或现金支付。', gov: '政府规费需通过官方链接直接支付给相关部门，不包含在本发票内。完整发票请在应用中查看。', req: '申请', inv: '发票号', amt: '应付金额', test: '测试副本' },
    reminder: { s: '发票 {n} 付款提醒', t: '公司服务费发票提醒', b: '温馨提醒：发票 {n}（金额 {amt}）尚未支付，付款后我们将开始或继续办理您的业务。', btn: '查看并支付发票' },
  },
  fr: {
    welcome: { s: 'Bienvenue chez Truthful · confirmez votre e-mail', t: 'Bienvenue chez Truthful', b: 'Votre compte est presque prêt. Confirmez votre e-mail d’un geste pour suivre vos démarches pas à pas et recevoir en premier chaque mise à jour importante.', btn: 'Confirmer mon e-mail' },
    confirmed: { s: 'Votre e-mail est confirmé', t: 'Votre e-mail est confirmé', lead: 'Votre compte est prêt. Voici la suite :', steps: ['Ouvrez l’application et choisissez le service dont vous avez besoin.', 'Saisissez vos informations et téléversez les documents requis (passeport, pièce d’identité, etc.).', 'Nous examinons votre demande et suivons le dossier auprès des autorités.', 'Nous vous informons à chaque étape ici et dans l’application, et votre facture arrive par e-mail.'], btn: 'Ouvrir l’application' },
    code: { s: 'Votre code {code}', t: 'Code de vérification', b: 'Saisissez ce code dans l’application pour définir un nouveau mot de passe. Valable 10 minutes. Si vous ne l’avez pas demandé, ignorez ce message.' },
    received: { s: 'Nous avons reçu votre demande', t: 'Nous avons reçu votre demande', b: 'Notre équipe va examiner votre demande et vous indiquer la prochaine étape. Suivez l’avancement dans l’application.' },
    docs: { s: 'Documents requis pour votre demande', t: 'Documents complémentaires requis', b: 'Pour poursuivre votre demande, nous avons besoin des documents ci-dessous. Téléversez-les dans l’application.' },
    review: { s: 'Votre demande est en cours d’examen', t: 'Nous examinons votre demande', b: 'Nous avons bien reçu vos documents et nos spécialistes suivent votre dossier auprès des autorités compétentes.', btn: 'Suivre la demande' },
    done: { s: 'Votre démarche est terminée', t: 'Votre démarche est terminée avec succès', b: 'Nous avons le plaisir de vous confirmer que votre demande est entièrement traitée. Vous pouvez consulter et télécharger vos documents finaux dans l’application.', btn: 'Voir et télécharger les documents' },
    invoice: { s: 'Facture {n}', t: 'Facture des honoraires de la société', pay: 'Paiement à l’avance par virement bancaire ou en espèces.', gov: 'Les frais gouvernementaux sont payés directement à l’autorité via son lien officiel et ne figurent pas sur cette facture. La facture complète est dans l’application.', req: 'Demande', inv: 'Facture', amt: 'Montant dû', test: 'COPIE DE TEST' },
    reminder: { s: 'Rappel : facture {n}', t: 'Rappel de facture', b: 'Petit rappel : la facture {n} de {amt} est toujours en attente de paiement afin que nous puissions commencer ou poursuivre votre démarche.', btn: 'Voir et payer la facture' },
  },
  ur: {
    welcome: { s: 'ٹروتھ فل میں خوش آمدید · اپنی ای میل کی تصدیق کریں', t: 'ٹروتھ فل میں خوش آمدید', b: 'آپ کا اکاؤنٹ تقریباً تیار ہے۔ ایک ٹیپ سے ای میل کی تصدیق کریں تاکہ اپنی کارروائی قدم بہ قدم دیکھیں اور ہر اہم اپ ڈیٹ سب سے پہلے پائیں۔', btn: 'میری ای میل کی تصدیق کریں' },
    confirmed: { s: 'آپ کے ای میل کی تصدیق ہو گئی', t: 'آپ کے ای میل کی تصدیق ہو گئی', lead: 'آپ کا اکاؤنٹ تیار ہے۔ اگلے مراحل یہ ہیں:', steps: ['ایپ کھولیں اور اپنی مطلوبہ سروس منتخب کریں۔', 'اپنی معلومات درج کریں اور مطلوبہ دستاویزات (پاسپورٹ، شناختی کارڈ وغیرہ) اپ لوڈ کریں۔', 'ہم آپ کی درخواست کا جائزہ لیتے ہیں اور سرکاری اداروں کے ساتھ کارروائی کی پیروی کرتے ہیں۔', 'ہم ہر مرحلے کی اطلاع یہاں اور ایپ میں دیتے ہیں، اور انوائس آپ کے ای میل پر آئے گا۔'], btn: 'ایپ کھولیں' },
    code: { s: 'آپ کا کوڈ {code}', t: 'تصدیقی کوڈ', b: 'نیا پاس ورڈ مقرر کرنے کے لیے یہ کوڈ ایپ میں درج کریں۔ 10 منٹ تک کارآمد ہے۔ اگر آپ نے یہ نہیں مانگا تو اس پیغام کو نظرانداز کر دیں۔' },
    received: { s: 'ہمیں آپ کی درخواست مل گئی', t: 'ہمیں آپ کی درخواست مل گئی', b: 'ہماری ٹیم آپ کی درخواست کا جائزہ لے کر اگلا قدم بتائے گی۔ آپ ایپ میں صورتحال دیکھ سکتے ہیں۔' },
    docs: { s: 'آپ کی درخواست کے لیے دستاویزات درکار ہیں', t: 'مزید دستاویزات درکار ہیں', b: 'درخواست جاری رکھنے کے لیے ہمیں درج ذیل دستاویزات چاہییں۔ انہیں ایپ میں اپ لوڈ کریں۔' },
    review: { s: 'آپ کی درخواست زیرِ جائزہ ہے', t: 'ہم آپ کی درخواست کا جائزہ لے رہے ہیں', b: 'آپ کی دستاویزات موصول ہو گئی ہیں اور ہمارے ماہرین متعلقہ سرکاری اداروں کے ساتھ آپ کا معاملہ دیکھ رہے ہیں۔', btn: 'درخواست کی صورتحال دیکھیں' },
    done: { s: 'آپ کا معاملہ مکمل ہو گیا', t: 'آپ کا معاملہ کامیابی سے مکمل ہو گیا', b: 'ہمیں یہ بتاتے ہوئے خوشی ہے کہ آپ کی درخواست مکمل ہو چکی ہے۔ حتمی دستاویزات ایپ میں دیکھیں اور ڈاؤن لوڈ کریں۔', btn: 'دستاویزات دیکھیں اور ڈاؤن لوڈ کریں' },
    invoice: { s: 'انوائس {n}', t: 'کمپنی کی فیس کا انوائس', pay: 'ادائیگی پیشگی بینک ٹرانسفر یا نقد کے ذریعے کریں۔', gov: 'سرکاری فیس متعلقہ ادارے کو اس کے سرکاری لنک کے ذریعے براہِ راست ادا کی جاتی ہے اور اس انوائس میں شامل نہیں۔ مکمل انوائس ایپ میں دیکھیں۔', req: 'درخواست', inv: 'انوائس نمبر', amt: 'واجب الادا رقم', test: 'آزمائشی نقل' },
    reminder: { s: 'انوائس {n} کی یاد دہانی', t: 'کمپنی کی فیس کے انوائس کی یاد دہانی', b: 'یاد دہانی: انوائس {n} بمبلغ {amt} ابھی تک ادا نہیں ہوا تاکہ ہم آپ کا معاملہ شروع یا جاری رکھ سکیں۔', btn: 'انوائس دیکھیں اور ادا کریں' },
  },
}

export const langOf = (l: string | null | undefined): Lang => (l && l in COPY ? (l as Lang) : 'en')
export const fill = (s: string, v: Record<string, string>): string => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '')
