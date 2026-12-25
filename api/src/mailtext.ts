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
  confirmReminder: Msg & { btn: string }
  emailChange: Msg & { btn: string }
  docsReceived: Msg & { btn: string }
  quote: Msg & { btn: string }
  govFees: Msg & { btn: string }
  receiptRejected: Msg & { btn: string }
  paymentReceived: Msg & { btn: string }
  submitted: Msg & { btn: string }
  statusUpdate: Msg & { btn: string }
  reviewReq: Msg & { btn: string }
  renewal: Msg & { btn: string }
}

export const COPY: Record<Lang, Copy> = {
  ar: {
    welcome: { s: 'مرحباً بك في تروثفل', t: 'مرحباً بك!', b: 'شكراً لتسجيلك لدينا. يرجى تأكيد بريدك الإلكتروني ليصلك عليه إصدار فواتير أتعابنا.', btn: 'تأكيد البريد الإلكتروني' },
    confirmed: { s: 'تم تأكيد بريدك الإلكتروني', t: 'تم تأكيد بريدك الإلكتروني', lead: 'أصبح حسابك جاهزاً. هذه خطواتك:', steps: ['افتح التطبيق واختر الخدمة التي تحتاجها.', 'أدخل بياناتك وارفع المستندات المطلوبة (جواز أو هوية أو غيرها).', 'نراجع طلبك ونتابع المعاملة مع الجهات الحكومية.', 'نخبرك بكل مرحلة هنا وفي التطبيق، وتصلك الفاتورة على بريدك.'], btn: 'افتح التطبيق' },
    code: { s: 'رمز التحقق {code}', t: 'رمز التحقق', b: 'أدخل هذا الرمز في التطبيق لتعيين كلمة مرور جديدة. صالح لمدة 10 دقائق. إن لم تطلبه فتجاهل هذه الرسالة.' },
    received: { s: 'استلمنا طلبك', t: 'استلمنا طلبك', b: 'سيراجع فريقنا طلبك ويخبرك بالخطوة التالية. يمكنك متابعة الحالة في التطبيق.' },
    docs: { s: 'مستندات مطلوبة لطلبك', t: 'نحتاج مستندات إضافية', b: 'لمتابعة طلبك نحتاج المستندات التالية. ارفعها من التطبيق.' },
    review: { s: 'طلبك قيد المراجعة', t: 'نراجع طلبك الآن', b: 'تم استلام مستنداتك بنجاح، ويعمل فريقنا على متابعة معاملتك مع الجهات الحكومية المختصة.', btn: 'متابعة حالة الطلب' },
    done: { s: 'تم إنجاز معاملتك', t: 'اكتملت معاملتك بنجاح', b: 'يسعدنا إبلاغك بأن طلبك قد تم إنجازه بالكامل. يمكنك عرض المستندات النهائية وتحميلها من التطبيق.', btn: 'عرض وتحميل المستندات' },
    invoice: { s: 'فاتورة {n}', t: 'فاتورة أتعاب الشركة', pay: 'الدفع مقدماً بالتحويل البنكي أو نقداً.', gov: 'الرسوم الحكومية تُدفع مباشرة للجهة عبر رابطها الرسمي ولا تشملها هذه الفاتورة. تجد الفاتورة الكاملة في التطبيق.', req: 'الطلب', inv: 'رقم الفاتورة', amt: 'المبلغ المستحق', test: 'نسخة تجريبية' },
    reminder: { s: 'تذكير بفاتورة الأتعاب {n}', t: 'تذكير بفاتورة أتعاب الشركة', b: 'نذكّرك بأن الفاتورة رقم {n} بقيمة {amt} لا تزال بانتظار السداد لنبدأ أو نواصل متابعة معاملتك.', btn: 'عرض الفاتورة وسدادها' },
    confirmReminder: { s: 'أكّد بريدك الإلكتروني', t: 'أكّد بريدك الإلكتروني', b: 'ما زال حسابك بانتظار تأكيد البريد. اضغط الزر لتفعيله ومتابعة معاملاتك.', btn: 'أكّد بريدك' },
    emailChange: { s: 'تنبيه تغيير البريد', t: 'تنبيه تغيير البريد', b: 'وصلنا طلب لتغيير بريد حسابك. إن لم تطلبه، أمّن حسابك فوراً وتواصل معنا.', btn: 'تأمين الحساب' },
    docsReceived: { s: 'تم استلام مستنداتك', t: 'تم استلام مستنداتك', b: 'استلمنا مستنداتك وسنراجعها الآن، ونعلمك بالخطوة التالية.', btn: 'تابع طلبك' },
    quote: { s: 'عرض السعر الخاص بك', t: 'عرض السعر الخاص بك', b: 'جهّزنا عرض سعر معاملتك. أتعابنا منفصلة عن الرسوم الحكومية التي تدفعها مباشرة برابط حكومي.', btn: 'عرض السعر' },
    govFees: { s: 'رابط دفع الرسوم الحكومية', t: 'رابط دفع الرسوم الحكومية', b: 'هذا رابط الدفع الحكومي الرسمي. ادفع مباشرة للجهة ثم ارفع الإيصال في حسابك.', btn: 'الدفع الحكومي' },
    receiptRejected: { s: 'إيصال الدفع غير مقبول', t: 'إيصال الدفع غير مقبول', b: 'لم نتمكن من التحقق من إيصال الدفع. يرجى رفع نسخة واضحة وكاملة من حسابك.', btn: 'ارفع الإيصال' },
    paymentReceived: { s: 'استلمنا دفعتك', t: 'استلمنا دفعتك', b: 'تم تأكيد استلام دفعتك. نتابع معاملتك ونحدّثك بكل خطوة حتى الإصدار.', btn: 'تابع طلبك' },
    submitted: { s: 'قدّمنا معاملتك', t: 'قدّمنا معاملتك', b: 'تم تقديم معاملتك للجهة المختصة، ونتابعها حتى الإصدار.', btn: 'تابع طلبك' },
    statusUpdate: { s: 'تحديث حالة طلبك', t: 'تحديث حالة طلبك', b: 'طرأ تحديث مهم على حالة طلبك. ادخل حسابك لمعرفة التفاصيل والخطوة التالية.', btn: 'تابع طلبك' },
    reviewReq: { s: 'رأيك يهمّنا', t: 'رأيك يهمّنا', b: 'سعدنا بخدمتك. تقييمك يساعدنا على التحسين ويساعد غيرك على الاختيار بثقة.', btn: 'قيّمنا' },
    renewal: { s: 'تذكير بتجديد مستندك', t: 'تذكير بتجديد مستندك', b: 'يقترب انتهاء مستندك. ابدأ التجديد مبكراً معنا لتجنب أي غرامات أو انقطاع.', btn: 'جدّد الآن' },
  },
  en: {
    welcome: { s: 'Welcome to Truthful', t: 'Welcome!', b: 'Thank you for registering. Please confirm your email so we can send you the invoice for our fee.', btn: 'Confirm my email' },
    confirmed: { s: 'Your email is confirmed', t: 'Your email is confirmed', lead: 'Your account is ready. Here is what happens next:', steps: ['Open the app and choose the service you need.', 'Enter your details and upload the required documents (passport, ID, etc.).', 'We review your request and follow the transaction with the authorities.', 'We update you at every stage here and in the app, and your invoice arrives by email.'], btn: 'Open the app' },
    code: { s: 'Your code {code}', t: 'Your verification code', b: 'Enter this code in the app to set a new password. Valid for 10 minutes. If you did not ask for it, ignore this email.' },
    received: { s: 'We received your request', t: 'We received your request', b: 'Our team will review your request and tell you the next step. You can follow the status in the app.' },
    docs: { s: 'Documents needed for your request', t: 'We need more documents', b: 'To continue your request we need the documents below. Upload them in the app.' },
    review: { s: 'Your request is under review', t: 'Your request is under review', b: 'We have received your documents and our specialists are following up on your transaction with the relevant authorities.', btn: 'Track request' },
    done: { s: 'Your transaction is complete', t: 'Your transaction is complete', b: 'We are pleased to confirm that your request has been completed. You can view and download your final documents in the app.', btn: 'View & download documents' },
    invoice: { s: 'Invoice {n}', t: 'Invoice for the Company fee', pay: 'Payable in advance by bank transfer or cash.', gov: 'Government fees are paid directly to the authority through its official link and are not part of this invoice. The full invoice is in the app.', req: 'Request', inv: 'Invoice', amt: 'Amount due', test: 'TEST COPY' },
    reminder: { s: 'Reminder: invoice {n}', t: 'Company fee invoice reminder', b: 'A friendly reminder that invoice {n} for {amt} is still pending payment so we can start or continue your transaction.', btn: 'View & pay invoice' },
    confirmReminder: { s: 'Confirm your email', t: 'Confirm your email', b: 'Your account is still waiting for email confirmation. Tap the button to activate it and continue.', btn: 'Confirm email' },
    emailChange: { s: 'Email change alert', t: 'Email change alert', b: 'We received a request to change your account email. If you did not ask for this, secure your account now and contact us.', btn: 'Secure account' },
    docsReceived: { s: 'Your documents were received', t: 'Your documents were received', b: 'We received your documents and will review them now, then update you on the next step.', btn: 'Track request' },
    quote: { s: 'Your quotation', t: 'Your quotation', b: 'Your quotation is ready. Our fee is separate from government fees, which you pay directly through an official link.', btn: 'View quotation' },
    govFees: { s: 'Government fee payment link', t: 'Government fee payment link', b: 'This is the official government payment link. Pay the authority directly, then upload the receipt in your account.', btn: 'Pay government fee' },
    receiptRejected: { s: 'Payment receipt not accepted', t: 'Payment receipt not accepted', b: 'We could not verify your payment receipt. Please upload a clear, complete copy from your account.', btn: 'Upload receipt' },
    paymentReceived: { s: 'We received your payment', t: 'We received your payment', b: 'Your payment is confirmed. We will continue your transaction and update you at every step.', btn: 'Track request' },
    submitted: { s: 'We submitted your transaction', t: 'We submitted your transaction', b: 'Your transaction was officially submitted to the authority and we will follow it until issuance.', btn: 'Track request' },
    statusUpdate: { s: 'Your request status changed', t: 'Your request status changed', b: 'There is an important update on your request. Open your account for the details and next step.', btn: 'Track request' },
    reviewReq: { s: 'Your opinion matters', t: 'Your opinion matters', b: 'We were glad to serve you. Your review helps us improve and helps others choose with confidence.', btn: 'Review us' },
    renewal: { s: 'Document renewal reminder', t: 'Document renewal reminder', b: 'Your document is about to expire. Start the renewal early with us to avoid fines or interruption.', btn: 'Renew now' },
  },
  ru: {
    welcome: { s: 'Добро пожаловать в Truthful', t: 'Добро пожаловать!', b: 'Спасибо за регистрацию. Подтвердите адрес электронной почты, чтобы мы могли отправлять вам счета за наши услуги.', btn: 'Подтвердить почту' },
    confirmed: { s: 'Ваша почта подтверждена', t: 'Ваша почта подтверждена', lead: 'Ваш аккаунт готов. Что дальше:', steps: ['Откройте приложение и выберите нужную услугу.', 'Введите данные и загрузите необходимые документы (паспорт, удостоверение и т. д.).', 'Мы проверим вашу заявку и будем вести оформление в государственных органах.', 'Мы сообщаем о каждом этапе здесь и в приложении, а счёт придёт на вашу почту.'], btn: 'Открыть приложение' },
    code: { s: 'Ваш код {code}', t: 'Код подтверждения', b: 'Введите этот код в приложении, чтобы задать новый пароль. Действует 10 минут. Если вы его не запрашивали, проигнорируйте письмо.' },
    received: { s: 'Мы получили вашу заявку', t: 'Мы получили вашу заявку', b: 'Наша команда проверит заявку и сообщит о следующем шаге. Следить за статусом можно в приложении.' },
    docs: { s: 'Нужны документы по вашей заявке', t: 'Нужны дополнительные документы', b: 'Чтобы продолжить работу, нам нужны документы из списка ниже. Загрузите их в приложении.' },
    review: { s: 'Ваша заявка на рассмотрении', t: 'Мы рассматриваем вашу заявку', b: 'Документы получены, и наши специалисты ведут ваше дело в соответствующих государственных органах.', btn: 'Отследить заявку' },
    done: { s: 'Ваша заявка выполнена', t: 'Ваша заявка успешно выполнена', b: 'С радостью сообщаем, что ваша заявка полностью выполнена. Итоговые документы можно открыть и скачать в приложении.', btn: 'Открыть документы' },
    invoice: { s: 'Счёт {n}', t: 'Счёт за услуги компании', pay: 'Оплата вперёд банковским переводом или наличными.', gov: 'Государственные сборы оплачиваются напрямую органу по его официальной ссылке и в этот счёт не входят. Полный счёт — в приложении.', req: 'Заявка', inv: 'Счёт №', amt: 'К оплате', test: 'ТЕСТОВАЯ КОПИЯ' },
    reminder: { s: 'Напоминание: счёт {n}', t: 'Напоминание о счёте компании', b: 'Напоминаем, что счёт {n} на сумму {amt} ещё не оплачен. После оплаты мы начнём или продолжим оформление.', btn: 'Открыть счёт и оплатить' },
    confirmReminder: { s: 'Подтвердите почту', t: 'Подтвердите почту', b: 'Ваш аккаунт всё ещё ждёт подтверждения почты. Нажмите кнопку, чтобы активировать его.', btn: 'Подтвердить' },
    emailChange: { s: 'Запрос на смену почты', t: 'Запрос на смену почты', b: 'Мы получили запрос на смену почты аккаунта. Если это были не вы, срочно защитите аккаунт и свяжитесь с нами.', btn: 'Защитить аккаунт' },
    docsReceived: { s: 'Документы получены', t: 'Документы получены', b: 'Мы получили ваши документы и проверим их, затем сообщим следующий шаг.', btn: 'Отследить заявку' },
    quote: { s: 'Ваше предложение', t: 'Ваше предложение', b: 'Предложение готово. Наш гонорар отделён от государственных сборов, которые вы платите напрямую по официальной ссылке.', btn: 'Открыть предложение' },
    govFees: { s: 'Ссылка для оплаты госсбора', t: 'Ссылка для оплаты госсбора', b: 'Это официальная ссылка оплаты. Оплатите органу напрямую и загрузите квитанцию в аккаунт.', btn: 'Оплатить сбор' },
    receiptRejected: { s: 'Квитанция не принята', t: 'Квитанция не принята', b: 'Мы не смогли проверить квитанцию. Загрузите чёткую полную копию из аккаунта.', btn: 'Загрузить квитанцию' },
    paymentReceived: { s: 'Оплата получена', t: 'Оплата получена', b: 'Оплата подтверждена. Продолжаем оформление и сообщаем о каждом шаге.', btn: 'Отследить заявку' },
    submitted: { s: 'Заявка подана', t: 'Заявка подана', b: 'Ваше дело официально подано в орган, мы ведём его до выдачи.', btn: 'Отследить заявку' },
    statusUpdate: { s: 'Статус заявки изменился', t: 'Статус заявки изменился', b: 'По вашей заявке важное обновление. Откройте аккаунт, чтобы узнать детали и следующий шаг.', btn: 'Отследить заявку' },
    reviewReq: { s: 'Ваше мнение важно', t: 'Ваше мнение важно', b: 'Были рады помочь. Ваш отзыв помогает нам стать лучше, а другим — выбирать уверенно.', btn: 'Оставить отзыв' },
    renewal: { s: 'Напоминание о продлении', t: 'Напоминание о продлении', b: 'Срок вашего документа скоро истекает. Начните продление заранее, чтобы избежать штрафов.', btn: 'Продлить' },
  },
  zh: {
    welcome: { s: '欢迎来到 Truthful', t: '欢迎您！', b: '感谢您的注册。请确认您的电子邮箱，以便我们向您发送服务费发票。', btn: '确认邮箱' },
    confirmed: { s: '您的邮箱已确认', t: '您的邮箱已确认', lead: '您的账户已就绪。接下来的步骤：', steps: ['打开应用，选择您需要的服务。', '填写资料并上传所需文件（护照、身份证等）。', '我们审核您的申请，并向政府部门跟进办理。', '我们会在此处和应用内通知您每个阶段，发票将发送到您的邮箱。'], btn: '打开应用' },
    code: { s: '您的验证码 {code}', t: '验证码', b: '请在应用中输入此验证码以设置新密码，10 分钟内有效。如非您本人操作，请忽略此邮件。' },
    received: { s: '我们已收到您的申请', t: '我们已收到您的申请', b: '我们的团队将审核您的申请并告知下一步。您可以在应用中查看进度。' },
    docs: { s: '您的申请需要补充文件', t: '需要补充文件', b: '为继续办理，我们需要以下文件。请在应用中上传。' },
    review: { s: '您的申请正在审核中', t: '我们正在审核您的申请', b: '我们已收到您的文件，专员正在向相关政府部门跟进您的业务。', btn: '查看进度' },
    done: { s: '您的业务已办理完成', t: '您的业务已成功办理', b: '很高兴通知您，您的申请已全部办理完成。您可以在应用中查看并下载最终文件。', btn: '查看并下载文件' },
    invoice: { s: '发票 {n}', t: '公司服务费发票', pay: '请提前通过银行转账或现金支付。', gov: '政府规费需通过官方链接直接支付给相关部门，不包含在本发票内。完整发票请在应用中查看。', req: '申请', inv: '发票号', amt: '应付金额', test: '测试副本' },
    reminder: { s: '发票 {n} 付款提醒', t: '公司服务费发票提醒', b: '温馨提醒：发票 {n}（金额 {amt}）尚未支付，付款后我们将开始或继续办理您的业务。', btn: '查看并支付发票' },
    confirmReminder: { s: '确认您的邮箱', t: '确认您的邮箱', b: '您的账户仍在等待邮箱确认。点击按钮激活并继续办理。', btn: '确认邮箱' },
    emailChange: { s: '邮箱变更提醒', t: '邮箱变更提醒', b: '我们收到了变更账户邮箱的请求。如非您本人操作，请立即保护账户并联系我们。', btn: '保护账户' },
    docsReceived: { s: '已收到您的文件', t: '已收到您的文件', b: '我们已收到您的文件，现进行审核，并会通知您下一步。', btn: '查看进度' },
    quote: { s: '您的报价', t: '您的报价', b: '您的报价已准备好。我们的服务费与政府规费分开，规费请通过官方链接直接支付。', btn: '查看报价' },
    govFees: { s: '政府规费付款链接', t: '政府规费付款链接', b: '这是官方付款链接。请直接支付给相关部门，然后在账户中上传收据。', btn: '支付规费' },
    receiptRejected: { s: '付款收据未被接受', t: '付款收据未被接受', b: '我们无法核实您的付款收据。请在账户中上传清晰完整的副本。', btn: '上传收据' },
    paymentReceived: { s: '已收到您的付款', t: '已收到您的付款', b: '您的付款已确认。我们将继续办理并在每一步通知您。', btn: '查看进度' },
    submitted: { s: '已提交您的业务', t: '已提交您的业务', b: '您的业务已正式提交至相关部门，我们将跟进直至签发。', btn: '查看进度' },
    statusUpdate: { s: '申请状态已更新', t: '申请状态已更新', b: '您的申请有重要更新。请打开账户查看详情和下一步。', btn: '查看进度' },
    reviewReq: { s: '您的意见很重要', t: '您的意见很重要', b: '很高兴为您服务。您的评价帮助我们改进，也帮助他人放心选择。', btn: '评价我们' },
    renewal: { s: '文件续期提醒', t: '文件续期提醒', b: '您的文件即将到期。请提前与我们开始续期，避免罚款或中断。', btn: '立即续期' },
  },
  fr: {
    welcome: { s: 'Bienvenue chez Truthful', t: 'Bienvenue !', b: 'Merci de votre inscription. Veuillez confirmer votre e-mail afin que nous puissions vous envoyer la facture de nos honoraires.', btn: 'Confirmer mon e-mail' },
    confirmed: { s: 'Votre e-mail est confirmé', t: 'Votre e-mail est confirmé', lead: 'Votre compte est prêt. Voici la suite :', steps: ['Ouvrez l’application et choisissez le service dont vous avez besoin.', 'Saisissez vos informations et téléversez les documents requis (passeport, pièce d’identité, etc.).', 'Nous examinons votre demande et suivons le dossier auprès des autorités.', 'Nous vous informons à chaque étape ici et dans l’application, et votre facture arrive par e-mail.'], btn: 'Ouvrir l’application' },
    code: { s: 'Votre code {code}', t: 'Code de vérification', b: 'Saisissez ce code dans l’application pour définir un nouveau mot de passe. Valable 10 minutes. Si vous ne l’avez pas demandé, ignorez ce message.' },
    received: { s: 'Nous avons reçu votre demande', t: 'Nous avons reçu votre demande', b: 'Notre équipe va examiner votre demande et vous indiquer la prochaine étape. Suivez l’avancement dans l’application.' },
    docs: { s: 'Documents requis pour votre demande', t: 'Documents complémentaires requis', b: 'Pour poursuivre votre demande, nous avons besoin des documents ci-dessous. Téléversez-les dans l’application.' },
    review: { s: 'Votre demande est en cours d’examen', t: 'Nous examinons votre demande', b: 'Nous avons bien reçu vos documents et nos spécialistes suivent votre dossier auprès des autorités compétentes.', btn: 'Suivre la demande' },
    done: { s: 'Votre démarche est terminée', t: 'Votre démarche est terminée avec succès', b: 'Nous avons le plaisir de vous confirmer que votre demande est entièrement traitée. Vous pouvez consulter et télécharger vos documents finaux dans l’application.', btn: 'Voir et télécharger les documents' },
    invoice: { s: 'Facture {n}', t: 'Facture des honoraires de la société', pay: 'Paiement à l’avance par virement bancaire ou en espèces.', gov: 'Les frais gouvernementaux sont payés directement à l’autorité via son lien officiel et ne figurent pas sur cette facture. La facture complète est dans l’application.', req: 'Demande', inv: 'Facture', amt: 'Montant dû', test: 'COPIE DE TEST' },
    reminder: { s: 'Rappel : facture {n}', t: 'Rappel de facture', b: 'Petit rappel : la facture {n} de {amt} est toujours en attente de paiement afin que nous puissions commencer ou poursuivre votre démarche.', btn: 'Voir et payer la facture' },
    confirmReminder: { s: 'Confirmez votre e-mail', t: 'Confirmez votre e-mail', b: 'Votre compte attend toujours la confirmation de l’e-mail. Touchez le bouton pour l’activer.', btn: 'Confirmer' },
    emailChange: { s: 'Alerte de changement d’e-mail', t: 'Alerte de changement d’e-mail', b: 'Nous avons reçu une demande de changement d’e-mail. Si ce n’était pas vous, sécurisez votre compte et contactez-nous.', btn: 'Sécuriser le compte' },
    docsReceived: { s: 'Documents reçus', t: 'Documents reçus', b: 'Nous avons reçu vos documents et les examinons, puis nous vous indiquerons la prochaine étape.', btn: 'Suivre la demande' },
    quote: { s: 'Votre devis', t: 'Votre devis', b: 'Votre devis est prêt. Nos honoraires sont séparés des frais gouvernementaux, payés directement via un lien officiel.', btn: 'Voir le devis' },
    govFees: { s: 'Lien de paiement des frais gouvernementaux', t: 'Lien de paiement des frais gouvernementaux', b: 'Voici le lien officiel de paiement. Payez l’autorité directement, puis téléversez le reçu dans votre compte.', btn: 'Payer les frais' },
    receiptRejected: { s: 'Reçu de paiement non accepté', t: 'Reçu de paiement non accepté', b: 'Nous n’avons pas pu vérifier votre reçu. Téléversez une copie claire et complète depuis votre compte.', btn: 'Téléverser le reçu' },
    paymentReceived: { s: 'Paiement reçu', t: 'Paiement reçu', b: 'Votre paiement est confirmé. Nous poursuivons votre démarche et vous informons à chaque étape.', btn: 'Suivre la demande' },
    submitted: { s: 'Dossier déposé', t: 'Dossier déposé', b: 'Votre dossier a été officiellement déposé auprès de l’autorité ; nous le suivons jusqu’à l’émission.', btn: 'Suivre la demande' },
    statusUpdate: { s: 'Statut de votre demande mis à jour', t: 'Statut de votre demande mis à jour', b: 'Une mise à jour importante concerne votre demande. Ouvrez votre compte pour les détails et la prochaine étape.', btn: 'Suivre la demande' },
    reviewReq: { s: 'Votre avis compte', t: 'Votre avis compte', b: 'Nous étions ravis de vous servir. Votre avis nous aide à progresser et aide les autres à choisir en confiance.', btn: 'Nous évaluer' },
    renewal: { s: 'Rappel de renouvellement', t: 'Rappel de renouvellement', b: 'Votre document arrive à expiration. Commencez le renouvellement tôt pour éviter amendes ou interruption.', btn: 'Renouveler' },
  },
  ur: {
    welcome: { s: 'ٹروتھ فل میں خوش آمدید', t: 'خوش آمدید!', b: 'رجسٹر کرنے کا شکریہ۔ براہِ کرم اپنے ای میل کی تصدیق کریں تاکہ ہم آپ کو اپنی فیس کا انوائس بھیج سکیں۔', btn: 'ای میل کی تصدیق کریں' },
    confirmed: { s: 'آپ کے ای میل کی تصدیق ہو گئی', t: 'آپ کے ای میل کی تصدیق ہو گئی', lead: 'آپ کا اکاؤنٹ تیار ہے۔ اگلے مراحل یہ ہیں:', steps: ['ایپ کھولیں اور اپنی مطلوبہ سروس منتخب کریں۔', 'اپنی معلومات درج کریں اور مطلوبہ دستاویزات (پاسپورٹ، شناختی کارڈ وغیرہ) اپ لوڈ کریں۔', 'ہم آپ کی درخواست کا جائزہ لیتے ہیں اور سرکاری اداروں کے ساتھ کارروائی کی پیروی کرتے ہیں۔', 'ہم ہر مرحلے کی اطلاع یہاں اور ایپ میں دیتے ہیں، اور انوائس آپ کے ای میل پر آئے گا۔'], btn: 'ایپ کھولیں' },
    code: { s: 'آپ کا کوڈ {code}', t: 'تصدیقی کوڈ', b: 'نیا پاس ورڈ مقرر کرنے کے لیے یہ کوڈ ایپ میں درج کریں۔ 10 منٹ تک کارآمد ہے۔ اگر آپ نے یہ نہیں مانگا تو اس پیغام کو نظرانداز کر دیں۔' },
    received: { s: 'ہمیں آپ کی درخواست مل گئی', t: 'ہمیں آپ کی درخواست مل گئی', b: 'ہماری ٹیم آپ کی درخواست کا جائزہ لے کر اگلا قدم بتائے گی۔ آپ ایپ میں صورتحال دیکھ سکتے ہیں۔' },
    docs: { s: 'آپ کی درخواست کے لیے دستاویزات درکار ہیں', t: 'مزید دستاویزات درکار ہیں', b: 'درخواست جاری رکھنے کے لیے ہمیں درج ذیل دستاویزات چاہییں۔ انہیں ایپ میں اپ لوڈ کریں۔' },
    review: { s: 'آپ کی درخواست زیرِ جائزہ ہے', t: 'ہم آپ کی درخواست کا جائزہ لے رہے ہیں', b: 'آپ کی دستاویزات موصول ہو گئی ہیں اور ہمارے ماہرین متعلقہ سرکاری اداروں کے ساتھ آپ کا معاملہ دیکھ رہے ہیں۔', btn: 'درخواست کی صورتحال دیکھیں' },
    done: { s: 'آپ کا معاملہ مکمل ہو گیا', t: 'آپ کا معاملہ کامیابی سے مکمل ہو گیا', b: 'ہمیں یہ بتاتے ہوئے خوشی ہے کہ آپ کی درخواست مکمل ہو چکی ہے۔ حتمی دستاویزات ایپ میں دیکھیں اور ڈاؤن لوڈ کریں۔', btn: 'دستاویزات دیکھیں اور ڈاؤن لوڈ کریں' },
    invoice: { s: 'انوائس {n}', t: 'کمپنی کی فیس کا انوائس', pay: 'ادائیگی پیشگی بینک ٹرانسفر یا نقد کے ذریعے کریں۔', gov: 'سرکاری فیس متعلقہ ادارے کو اس کے سرکاری لنک کے ذریعے براہِ راست ادا کی جاتی ہے اور اس انوائس میں شامل نہیں۔ مکمل انوائس ایپ میں دیکھیں۔', req: 'درخواست', inv: 'انوائس نمبر', amt: 'واجب الادا رقم', test: 'آزمائشی نقل' },
    reminder: { s: 'انوائس {n} کی یاد دہانی', t: 'کمپنی کی فیس کے انوائس کی یاد دہانی', b: 'یاد دہانی: انوائس {n} بمبلغ {amt} ابھی تک ادا نہیں ہوا تاکہ ہم آپ کا معاملہ شروع یا جاری رکھ سکیں۔', btn: 'انوائس دیکھیں اور ادا کریں' },
    confirmReminder: { s: 'اپنے ای میل کی تصدیق کریں', t: 'اپنے ای میل کی تصدیق کریں', b: 'آپ کا اکاؤنٹ ابھی ای میل کی تصدیق کا منتظر ہے۔ فعال کرنے کے لیے بٹن دبائیں۔', btn: 'تصدیق کریں' },
    emailChange: { s: 'ای میل تبدیلی کا الرٹ', t: 'ای میل تبدیلی کا الرٹ', b: 'ہمیں آپ کے اکاؤنٹ کا ای میل بدلنے کی درخواست ملی ہے۔ اگر آپ نے نہیں مانگا تو اکاؤنٹ محفوظ کریں اور ہم سے رابطہ کریں۔', btn: 'اکاؤنٹ محفوظ کریں' },
    docsReceived: { s: 'آپ کی دستاویزات مل گئیں', t: 'آپ کی دستاویزات مل گئیں', b: 'ہمیں آپ کی دستاویزات مل گئی ہیں اور ہم جائزہ لے رہے ہیں، پھر اگلا قدم بتائیں گے۔', btn: 'درخواست دیکھیں' },
    quote: { s: 'آپ کا کوٹیشن', t: 'آپ کا کوٹیشن', b: 'آپ کا کوٹیشن تیار ہے۔ ہماری فیس سرکاری فیس سے الگ ہے، جو آپ سرکاری لنک سے براہِ راست ادا کرتے ہیں۔', btn: 'کوٹیشن دیکھیں' },
    govFees: { s: 'سرکاری فیس کی ادائیگی کا لنک', t: 'سرکاری فیس کی ادائیگی کا لنک', b: 'یہ سرکاری ادائیگی کا لنک ہے۔ ادارے کو براہِ راست ادا کریں پھر رسید اکاؤنٹ میں اپ لوڈ کریں۔', btn: 'سرکاری فیس ادا کریں' },
    receiptRejected: { s: 'ادائیگی کی رسید قبول نہیں ہوئی', t: 'ادائیگی کی رسید قبول نہیں ہوئی', b: 'ہم آپ کی رسید کی تصدیق نہیں کر سکے۔ اکاؤنٹ سے واضح مکمل نقل اپ لوڈ کریں۔', btn: 'رسید اپ لوڈ کریں' },
    paymentReceived: { s: 'آپ کی ادائیگی مل گئی', t: 'آپ کی ادائیگی مل گئی', b: 'آپ کی ادائیگی کی تصدیق ہو گئی۔ ہم معاملہ جاری رکھتے ہیں اور ہر قدم پر اطلاع دیتے ہیں۔', btn: 'درخواست دیکھیں' },
    submitted: { s: 'ہم نے آپ کا معاملہ جمع کر دیا', t: 'ہم نے آپ کا معاملہ جمع کر دیا', b: 'آپ کا معاملہ متعلقہ ادارے میں باضابطہ جمع ہو گیا ہے، ہم اجرا تک پیروی کرتے ہیں۔', btn: 'درخواست دیکھیں' },
    statusUpdate: { s: 'آپ کی درخواست کی صورتحال بدل گئی', t: 'آپ کی درخواست کی صورتحال بدل گئی', b: 'آپ کی درخواست میں اہم تبدیلی آئی ہے۔ تفصیل اور اگلے قدم کے لیے اکاؤنٹ کھولیں۔', btn: 'درخواست دیکھیں' },
    reviewReq: { s: 'آپ کی رائے اہم ہے', t: 'آپ کی رائے اہم ہے', b: 'آپ کی خدمت کر کے خوشی ہوئی۔ آپ کی رائے ہمیں بہتر بناتی ہے اور دوسروں کو اعتماد سے چننے میں مدد دیتی ہے۔', btn: 'رائے دیں' },
    renewal: { s: 'دستاویز کی تجدید کی یاد دہانی', t: 'دستاویز کی تجدید کی یاد دہانی', b: 'آپ کی دستاویز ختم ہونے والی ہے۔ جرمانے یا رکاوٹ سے بچنے کے لیے تجدید جلد شروع کریں۔', btn: 'ابھی تجدید کریں' },
  },
}

export const langOf = (l: string | null | undefined): Lang => (l && l in COPY ? (l as Lang) : 'ar') // client language first; Arabic is the default, English the template fallback
export const fill = (s: string, v: Record<string, string>): string => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '')
