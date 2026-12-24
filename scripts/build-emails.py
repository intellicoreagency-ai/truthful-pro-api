#!/usr/bin/env python3
"""Builds the Brevo email templates (4 templates x 6 languages) into emails/<lang>/<name>.html and emails/signature.html.
Table layout, inline styles, 600px, dark. Transactional params: {{ params.x }}; marketing: {{ contact.FIRSTNAME }} and {{ unsubscribe }}."""
import os, html
ROOT = os.path.join(os.path.dirname(__file__), '..', 'emails')
IMG = 'https://truthfulclearance.com/email/footer-rashid.png'
WA = 'https://wa.me/971585144005'
SITE = 'https://truthfulclearance.com'
SOC = [('Instagram', 'https://www.instagram.com/truthfulclearing/'), ('Facebook', 'https://www.facebook.com/truthfulclearance'), ('TikTok', 'https://www.tiktok.com/@truthfulclearance')]
OR, BG, CARD, TXT, MUT = '#ff991c', '#000000', '#0a0a0a', '#e6e6e6', '#9a9a9a'

FONT = {
 'en': "Inter,'Helvetica Neue',Helvetica,Arial,sans-serif",
 'fr': "Inter,'Helvetica Neue',Helvetica,Arial,sans-serif",
 'ru': "Inter,'Segoe UI','Helvetica Neue',Arial,sans-serif",
 'zh': "'PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans SC',Arial,sans-serif",
 'ar': "'Cairo','Segoe UI',Tahoma,'Geeza Pro',Arial,sans-serif",
 'ur': "'Noto Nastaliq Urdu','Jameel Noori Nastaleeq','Geeza Pro','Segoe UI',Tahoma,Arial,sans-serif",
}
RTL = {'ar', 'ur'}
LANGS = ['ar', 'en', 'ru', 'zh', 'fr', 'ur']
# shared strings
S = {
 'brand': {'ar': 'تروثفول', 'en': 'Truthful', 'ru': 'Truthful', 'zh': 'Truthful', 'fr': 'Truthful', 'ur': 'ٹروتھفل'},
 'tag': {'ar': 'خدمات تخليص المعاملات · الإمارات', 'en': 'Document clearing services · UAE', 'ru': 'Оформление документов · ОАЭ', 'zh': '文件办理服务 · 阿联酋', 'fr': 'Services de démarches administratives · EAU', 'ur': 'دستاویزات کی کلیئرنگ سروسز · یو اے ای'},
 'regards': {'ar': 'مع خالص التقدير،', 'en': 'Kind regards,', 'ru': 'С уважением,', 'zh': '此致敬礼，', 'fr': 'Cordialement,', 'ur': 'خلوص کے ساتھ،'},
 'team': {'ar': 'فريق تروثفول', 'en': 'The Truthful team', 'ru': 'Команда Truthful', 'zh': 'Truthful 团队', 'fr': "L'équipe Truthful", 'ur': 'ٹروتھفل ٹیم'},
 'alt': {'ar': 'Rashid Al Ahmad · مستشار · تروثفول لخدمات تخليص المعاملات', 'en': 'Rashid Al Ahmad · Counsellor · Truthful Clearance Services', 'ru': 'Rashid Al Ahmad · Консультант · Truthful Clearance Services', 'zh': 'Rashid Al Ahmad · 顾问 · Truthful Clearance Services', 'fr': 'Rashid Al Ahmad · Conseiller · Truthful Clearance Services', 'ur': 'Rashid Al Ahmad · کونسلر · Truthful Clearance Services'},
 'disc': {
  'ar': 'إخلاء مسؤولية: هذا البريد ومرفقاته سرّية وموجّهة للمستلم المذكور فقط. إذا وصلك بالخطأ، يرجى إبلاغ المرسل وحذفه. تروثفول لتخليص المعاملات جهة خاصة لتخليص المعاملات وليست جهة حكومية.',
  'en': 'Disclaimer: This email and any attachments are confidential and intended only for the named recipient. If you received it by mistake, please notify the sender and delete it. Truthful Clearance Services is a private document-clearing service and is not a government entity.',
  'ru': 'Отказ от ответственности: это письмо и вложения конфиденциальны и предназначены только указанному получателю. Если вы получили его по ошибке, сообщите отправителю и удалите его. Truthful Clearance Services — частный сервис оформления документов, а не государственный орган.',
  'zh': '免责声明：本邮件及其附件属保密信息，仅供指定收件人使用。如您误收，请通知发件人并将其删除。Truthful Clearance Services 是私营文件办理服务机构，并非政府机构。',
  'fr': "Avertissement : ce courriel et ses pièces jointes sont confidentiels et destinés uniquement au destinataire indiqué. Si vous l'avez reçu par erreur, veuillez en informer l'expéditeur et le supprimer. Truthful Clearance Services est un service privé de démarches administratives et non un organisme gouvernemental.",
  'ur': 'دستبرداری: یہ ای میل اور اس کے منسلکات خفیہ ہیں اور صرف مذکورہ وصول کنندہ کے لیے ہیں۔ اگر یہ آپ کو غلطی سے ملی ہو تو براہِ کرم بھیجنے والے کو اطلاع دیں اور اسے حذف کر دیں۔ ٹروتھفل کلیئرنس سروسز دستاویزات کی کلیئرنگ کی نجی سروس ہے اور سرکاری ادارہ نہیں۔'},
 'unsub': {'ar': 'إلغاء الاشتراك', 'en': 'Unsubscribe', 'ru': 'Отписаться', 'zh': '退订', 'fr': 'Se désabonner', 'ur': 'ان سبسکرائب'},
 'why_t': {'ar': 'وصلك هذا البريد لأنك أرسلت طلبًا عبر موقعنا أو تطبيقنا.', 'en': 'You are receiving this email because you sent a request through our website or app.', 'ru': 'Вы получили это письмо, так как отправили запрос через наш сайт или приложение.', 'zh': '您收到此邮件，是因为您通过我们的网站或应用提交了请求。', 'fr': "Vous recevez ce courriel parce que vous avez envoyé une demande via notre site ou notre application.", 'ur': 'آپ کو یہ ای میل اس لیے ملی کہ آپ نے ہماری ویب سائٹ یا ایپ کے ذریعے درخواست بھیجی۔'},
 'why_m': {'ar': 'وصلك هذا البريد لأنك اشتركت في تحديثاتنا.', 'en': 'You are receiving this email because you subscribed to our updates.', 'ru': 'Вы получили это письмо, так как подписались на наши обновления.', 'zh': '您收到此邮件，是因为您订阅了我们的更新。', 'fr': 'Vous recevez ce courriel parce que vous êtes abonné à nos actualités.', 'ur': 'آپ کو یہ ای میل اس لیے ملی کہ آپ نے ہماری اپ ڈیٹس کے لیے سبسکرائب کیا۔'},
 'addr': {'ar': 'تروثفول لخدمات التخليص ذ.م.م · دبي، الإمارات العربية المتحدة', 'en': 'Truthful Clearance Services LLC · Dubai, United Arab Emirates', 'ru': 'Truthful Clearance Services LLC · Дубай, ОАЭ', 'zh': 'Truthful Clearance Services LLC · 阿联酋迪拜', 'fr': 'Truthful Clearance Services LLC · Dubaï, Émirats arabes unis', 'ur': 'ٹروتھفل کلیئرنس سروسز ایل ایل سی · دبئی، متحدہ عرب امارات'},
 'govfee': {'ar': 'الرسوم الحكومية تُدفع مباشرة للجهة الحكومية عبر رابطها الرسمي، ولا تحصّلها الشركة.', 'en': 'Government fees are paid directly to the authority through its official link; the Company never collects them.', 'ru': 'Государственные сборы оплачиваются напрямую ведомству по его официальной ссылке; компания их не принимает.', 'zh': '政府费用由您通过官方链接直接支付给主管部门，本公司不代收。', 'fr': "Les frais gouvernementaux se paient directement à l'autorité via son lien officiel ; la société ne les encaisse jamais.", 'ur': 'سرکاری فیس براہِ راست متعلقہ ادارے کو اس کے سرکاری لنک سے ادا کی جاتی ہے؛ کمپنی اسے وصول نہیں کرتی۔'},
}
HI = {'ar': 'مرحبًا', 'en': 'Hello', 'ru': 'Здравствуйте', 'zh': '您好', 'fr': 'Bonjour', 'ur': 'السلام علیکم'}
# per-template copy: subject, preheader, title, body paragraphs, button label, link
T = {}
T['welcome-confirm'] = {'kind': 'transactional', 'url': '{{ params.confirm_url }}', 'extra': None,
 'subject': {'ar': 'مرحبًا بك في تروثفول · أكّد بريدك الإلكتروني', 'en': 'Welcome to Truthful · confirm your email', 'ru': 'Добро пожаловать в Truthful · подтвердите email', 'zh': '欢迎来到 Truthful · 请确认您的邮箱', 'fr': 'Bienvenue chez Truthful · confirmez votre e-mail', 'ur': 'ٹروتھفل میں خوش آمدید · اپنی ای میل کی تصدیق کریں'},
 'pre': {'ar': 'خطوة واحدة لتفعيل بريدك.', 'en': 'One step to activate your email.', 'ru': 'Один шаг до активации почты.', 'zh': '只需一步即可激活您的邮箱。', 'fr': 'Une étape pour activer votre e-mail.', 'ur': 'ای میل فعال کرنے کے لیے ایک قدم۔'},
 'title': {'ar': 'مرحبًا بك!', 'en': 'Welcome!', 'ru': 'Добро пожаловать!', 'zh': '欢迎！', 'fr': 'Bienvenue !', 'ur': 'خوش آمدید!'},
 'body': {'ar': ['شكرًا لتسجيلك لدينا. يرجى تأكيد بريدك الإلكتروني ليصلك عليه إصدار فواتير أتعابنا.'],
          'en': ['Thank you for registering. Please confirm your email so we can send you the invoice for our fee.'],
          'ru': ['Спасибо за регистрацию. Подтвердите email, чтобы мы могли отправлять вам счёт на наше вознаграждение.'],
          'zh': ['感谢您的注册。请确认您的邮箱，以便我们向您发送服务费发票。'],
          'fr': ['Merci de votre inscription. Veuillez confirmer votre e-mail afin que nous puissions vous envoyer la facture de nos honoraires.'],
          'ur': ['رجسٹر ہونے کا شکریہ۔ براہِ کرم اپنی ای میل کی تصدیق کریں تاکہ ہم آپ کو اپنی فیس کا انوائس بھیج سکیں۔']},
 'btn': {'ar': 'تأكيد البريد الإلكتروني', 'en': 'Confirm my email', 'ru': 'Подтвердить email', 'zh': '确认邮箱', 'fr': 'Confirmer mon e-mail', 'ur': 'ای میل کی تصدیق کریں'}}
T['invoice'] = {'kind': 'transactional', 'url': SITE, 'extra': 'invoice',
 'subject': {'ar': 'فاتورة {{ params.invoice_number }} · تروثفول', 'en': 'Invoice {{ params.invoice_number }} · Truthful', 'ru': 'Счёт {{ params.invoice_number }} · Truthful', 'zh': '发票 {{ params.invoice_number }} · Truthful', 'fr': 'Facture {{ params.invoice_number }} · Truthful', 'ur': 'انوائس {{ params.invoice_number }} · ٹروتھفل'},
 'pre': {'ar': 'فاتورة أتعاب الشركة لطلبك.', 'en': 'The Company fee invoice for your request.', 'ru': 'Счёт на вознаграждение компании по вашему запросу.', 'zh': '您的请求对应的公司服务费发票。', 'fr': 'La facture des honoraires de la société pour votre demande.', 'ur': 'آپ کی درخواست کے لیے کمپنی کی فیس کا انوائس۔'},
 'title': {'ar': 'فاتورة أتعاب الشركة', 'en': 'Invoice for the Company fee', 'ru': 'Счёт на вознаграждение компании', 'zh': '公司服务费发票', 'fr': 'Facture des honoraires de la société', 'ur': 'کمپنی کی فیس کا انوائس'},
 'body': {'ar': ['الدفع مقدمًا بالتحويل البنكي أو نقدًا. {{ params.payment_note }}', S['govfee']['ar'] + ' تجد الفاتورة الكاملة في التطبيق.'],
          'en': ['Payable in advance by bank transfer or cash. {{ params.payment_note }}', S['govfee']['en'] + ' The full invoice is in the app.'],
          'ru': ['Оплата вперёд банковским переводом или наличными. {{ params.payment_note }}', S['govfee']['ru'] + ' Полный счёт доступен в приложении.'],
          'zh': ['请提前通过银行转账或现金支付。{{ params.payment_note }}', S['govfee']['zh'] + ' 完整发票可在应用中查看。'],
          'fr': ['Paiement à l\'avance par virement bancaire ou en espèces. {{ params.payment_note }}', S['govfee']['fr'] + ' La facture complète est dans l\'application.'],
          'ur': ['ادائیگی پیشگی بینک ٹرانسفر یا نقد کے ذریعے کریں۔ {{ params.payment_note }}', S['govfee']['ur'] + ' مکمل انوائس ایپ میں موجود ہے۔']},
 'btn': {'ar': 'تواصل معنا عبر واتساب', 'en': 'Contact us on WhatsApp', 'ru': 'Написать в WhatsApp', 'zh': '通过 WhatsApp 联系我们', 'fr': 'Nous écrire sur WhatsApp', 'ur': 'واٹس ایپ پر رابطہ کریں'}}
T['request-received'] = {'kind': 'transactional', 'url': WA, 'extra': None,
 'subject': {'ar': 'استلمنا طلبك · تروثفول', 'en': 'We received your request · Truthful', 'ru': 'Мы получили ваш запрос · Truthful', 'zh': '我们已收到您的请求 · Truthful', 'fr': 'Nous avons bien reçu votre demande · Truthful', 'ur': 'ہمیں آپ کی درخواست مل گئی · ٹروتھفل'},
 'pre': {'ar': 'سنتواصل معك قريبًا.', 'en': 'We will get back to you shortly.', 'ru': 'Мы скоро свяжемся с вами.', 'zh': '我们将尽快与您联系。', 'fr': 'Nous reviendrons vers vous rapidement.', 'ur': 'ہم جلد آپ سے رابطہ کریں گے۔'},
 'title': {'ar': 'استلمنا طلبك', 'en': 'We received your request', 'ru': 'Мы получили ваш запрос', 'zh': '我们已收到您的请求', 'fr': 'Nous avons bien reçu votre demande', 'ur': 'ہمیں آپ کی درخواست مل گئی'},
 'body': {'ar': ['شكرًا لتواصلك مع تروثفول. سيراجع فريقنا طلبك ويتواصل معك بخصوص الخطوة التالية.', 'إن كان لديك مستند أو سؤال عاجل، يمكنك مراسلتنا مباشرة عبر واتساب.'],
          'en': ['Thank you for contacting Truthful. Our team will review your request and get in touch about the next step.', 'If you have a document or an urgent question, you can message us directly on WhatsApp.'],
          'ru': ['Спасибо, что обратились в Truthful. Наша команда рассмотрит запрос и свяжется с вами по следующему шагу.', 'Если у вас есть документ или срочный вопрос, напишите нам напрямую в WhatsApp.'],
          'zh': ['感谢您联系 Truthful。我们的团队将审核您的请求，并就下一步与您联系。', '如有文件或紧急问题，您可以直接通过 WhatsApp 联系我们。'],
          'fr': ['Merci d\'avoir contacté Truthful. Notre équipe examinera votre demande et vous contactera pour la prochaine étape.', 'Si vous avez un document ou une question urgente, écrivez-nous directement sur WhatsApp.'],
          'ur': ['ٹروتھفل سے رابطہ کرنے کا شکریہ۔ ہماری ٹیم آپ کی درخواست دیکھ کر اگلے مرحلے کے بارے میں آپ سے رابطہ کرے گی۔', 'اگر آپ کے پاس کوئی دستاویز یا فوری سوال ہو تو ہمیں براہِ راست واٹس ایپ پر لکھیں۔']},
 'btn': {'ar': 'راسلنا على واتساب', 'en': 'Message us on WhatsApp', 'ru': 'Написать в WhatsApp', 'zh': '通过 WhatsApp 联系', 'fr': 'Écrire sur WhatsApp', 'ur': 'واٹس ایپ پر لکھیں'}}
T['followup'] = {'kind': 'marketing', 'url': SITE + '/services', 'extra': None,
 'subject': {'ar': 'كيف نساعدك في معاملاتك الحكومية؟', 'en': 'How can we help with your government transactions?', 'ru': 'Чем мы можем помочь с вашими гософормлениями?', 'zh': '我们如何协助您办理政府事务？', 'fr': 'Comment pouvons-nous vous aider dans vos démarches ?', 'ur': 'ہم آپ کی سرکاری کارروائیوں میں کیسے مدد کر سکتے ہیں؟'},
 'pre': {'ar': 'خدماتنا في مكان واحد.', 'en': 'Our services in one place.', 'ru': 'Наши услуги в одном месте.', 'zh': '我们的服务一站了解。', 'fr': 'Nos services au même endroit.', 'ur': 'ہماری خدمات ایک جگہ۔'},
 'title': {'ar': 'خدماتنا في مكان واحد', 'en': 'Our services in one place', 'ru': 'Наши услуги в одном месте', 'zh': '我们的服务一站了解', 'fr': 'Nos services au même endroit', 'ur': 'ہماری خدمات ایک جگہ'},
 'body': {'ar': ['نساعد الأفراد والشركات في تجهيز المستندات ومتابعة المعاملات الحكومية في دبي والإمارات: تأسيس الشركات، الإقامة والتأشيرات، خدمات العمل، الهوية الإماراتية والفحص الطبي، تصديق المستندات، المحاكم والقانوني، وعقود الإيجار.', 'أخبرنا بما تحتاجه، وسنساعدك في تحديد الخطوة التالية المناسبة.'],
          'en': ['We help individuals and companies prepare documents and follow up on government transactions in Dubai and the UAE: company formation, residency and visas, labour services, Emirates ID and medical, document attestation, courts and legal, and tenancy contracts.', 'Tell us what you need and we will help you find the right next step.'],
          'ru': ['Мы помогаем частным лицам и компаниям готовить документы и сопровождать гософормления в Дубае и ОАЭ: регистрация компаний, резидентство и визы, трудовые услуги, Emirates ID и медосмотр, легализация документов, суды и юридические вопросы, договоры аренды.', 'Расскажите, что вам нужно, и мы подскажем следующий шаг.'],
          'zh': ['我们协助个人和企业在迪拜及阿联酋准备文件并跟进政府事务：公司设立、居留与签证、劳工服务、Emirates ID 与体检、文件认证、法院与法律事务、租赁合同。', '告诉我们您的需求，我们将帮助您确定合适的下一步。'],
          'fr': ['Nous aidons particuliers et entreprises à préparer leurs documents et à suivre leurs démarches administratives à Dubaï et aux Émirats : création de société, résidence et visas, services du travail, Emirates ID et visite médicale, attestation de documents, tribunaux et juridique, contrats de location.', 'Dites-nous ce dont vous avez besoin et nous vous aiderons à trouver la bonne étape suivante.'],
          'ur': ['ہم افراد اور کمپنیوں کو دبئی اور یو اے ای میں دستاویزات تیار کرنے اور سرکاری کارروائیوں کی پیروی میں مدد دیتے ہیں: کمپنی کا قیام، اقامت اور ویزا، لیبر سروسز، ایمرٹس آئی ڈی اور میڈیکل، دستاویزات کی تصدیق، عدالتیں اور قانونی امور، اور کرایہ نامے۔', 'ہمیں بتائیں کہ آپ کو کیا چاہیے، ہم اگلا درست قدم طے کرنے میں مدد کریں گے۔']},
 'btn': {'ar': 'تصفّح خدماتنا', 'en': 'Browse our services', 'ru': 'Смотреть услуги', 'zh': '查看我们的服务', 'fr': 'Voir nos services', 'ur': 'ہماری خدمات دیکھیں'}}

T['booking'] = {'kind': 'transactional', 'url': '', 'extra': 'booking',
 'subject': {'ar': 'احجز موعدك · تروثفول', 'en': 'Book your appointment · Truthful', 'ru': 'Запишитесь на приём · Truthful', 'zh': '预约您的时间 · Truthful', 'fr': 'Réservez votre rendez-vous · Truthful', 'ur': 'اپنی اپائنٹمنٹ بک کریں · ٹروتھفل'},
 'pre': {'ar': 'اختر الوقت الذي يناسبك.', 'en': 'Pick a time that suits you.', 'ru': 'Выберите удобное время.', 'zh': '请选择合适的时间。', 'fr': 'Choisissez un créneau qui vous convient.', 'ur': 'اپنی سہولت کا وقت منتخب کریں۔'},
 'title': {'ar': 'احجز موعدك معنا', 'en': 'Book your appointment', 'ru': 'Запишитесь на приём', 'zh': '预约您的时间', 'fr': 'Réservez votre rendez-vous', 'ur': 'ہمارے ساتھ اپائنٹمنٹ بک کریں'},
 'body': {'ar': ['لننجز معاملتك بأسرع وقت، اختر الوقت المناسب لك وسيصلك تأكيد الموعد على بريدك الإلكتروني مباشرة. وإذا احتجنا إلى تغيير الوقت فسنتواصل معك عبر واتساب.'],
          'en': ['To complete your transaction quickly, pick a time that suits you and you will receive your confirmation by email right away. If we need to adjust the time, we will contact you on WhatsApp.'],
          'ru': ['Чтобы быстрее завершить вашу процедуру, выберите удобное время — подтверждение придёт на почту сразу. Если потребуется изменить время, мы свяжемся с вами в WhatsApp.'],
          'zh': ['为尽快办理您的事务，请选择合适的时间，确认邮件将立即发送到您的邮箱。如需调整时间，我们会通过 WhatsApp 联系您。'],
          'fr': ['Pour traiter votre dossier rapidement, choisissez un créneau qui vous convient ; vous recevrez aussitôt la confirmation par e-mail. Si nous devons modifier l\'horaire, nous vous contacterons sur WhatsApp.'],
          'ur': ['آپ کی کارروائی جلد مکمل کرنے کے لیے اپنی سہولت کا وقت منتخب کریں، تصدیق فوراً آپ کی ای میل پر آ جائے گی۔ اگر وقت بدلنا پڑا تو ہم واٹس ایپ پر رابطہ کریں گے۔']},
 'btn': {'ar': 'زيارة المكتب', 'en': 'Office visit', 'ru': 'Визит в офис', 'zh': '到店办理', 'fr': 'Visite au bureau', 'ur': 'دفتر آنا'},
 'btn2': {'ar': 'مكالمة فيديو', 'en': 'Video call', 'ru': 'Видеозвонок', 'zh': '视频通话', 'fr': 'Appel vidéo', 'ur': 'ویڈیو کال'},
 'svc': {'ar': 'معاملتك', 'en': 'Your transaction', 'ru': 'Ваша процедура', 'zh': '您的事务', 'fr': 'Votre démarche', 'ur': 'آپ کی کارروائی'},
 'hours': {'ar': 'الاثنين – السبت، من 9 صباحًا إلى 4 عصرًا', 'en': 'Mon – Sat, 9 AM – 4 PM', 'ru': 'Пн – Сб, 9:00 – 16:00', 'zh': '周一至周六，上午 9 点至下午 4 点', 'fr': 'Lun – Sam, 9 h – 16 h', 'ur': 'پیر تا ہفتہ، صبح 9 بجے سے شام 4 بجے تک'},
 'place': {'ar': 'القصيص بلازا، دبي', 'en': 'Al Qusais Plaza, Dubai', 'ru': 'Al Qusais Plaza, Дубай', 'zh': '迪拜 Al Qusais Plaza', 'fr': 'Al Qusais Plaza, Dubaï', 'ur': 'القصیص پلازہ، دبئی'},
 'note': {'ar': 'أحضر أصول المستندات معك. وإذا أردت تغيير الموعد فراسلنا على واتساب.', 'en': 'Please bring your original documents. Need to reschedule? Message us on WhatsApp.', 'ru': 'Возьмите с собой оригиналы документов. Нужно перенести? Напишите нам в WhatsApp.', 'zh': '请携带文件原件。需要改期？请通过 WhatsApp 联系我们。', 'fr': 'Apportez vos documents originaux. Besoin de reporter ? Écrivez-nous sur WhatsApp.', 'ur': 'اصل دستاویزات ساتھ لائیں۔ وقت بدلنا ہو تو واٹس ایپ پر لکھیں۔'}}

# ---- App journey templates (v9 look: banner + contact cells footer, no personal signature). Sent by the API with {{ params.* }}.
APP = 'https://truthfulclearance.com'
def tl(ar, en, ru, zh, fr, ur): return {'ar': ar, 'en': en, 'ru': ru, 'zh': zh, 'fr': fr, 'ur': ur}
T['app-welcome'] = dict(T['welcome-confirm'])
T['app-invoice'] = dict(T['invoice'])
T['app-confirmed'] = {'kind': 'transactional', 'url': '{{ params.app_url }}', 'extra': None,
 'subject': tl('تم تأكيد بريدك · هذه خطواتك التالية', 'Your email is confirmed · what happens next', 'Email подтверждён · что дальше', '邮箱已确认 · 接下来怎么办', 'E-mail confirmé · la suite', 'ای میل تصدیق شدہ · آگے کیا ہوگا'),
 'pre': tl('حسابك جاهز. أربع خطوات بسيطة.', 'Your account is ready. Four simple steps.', 'Аккаунт готов. Четыре простых шага.', '账户已就绪。四个简单步骤。', 'Votre compte est prêt. Quatre étapes simples.', 'آپ کا اکاؤنٹ تیار ہے۔ چار آسان مراحل۔'),
 'title': tl('تم تأكيد بريدك الإلكتروني', 'Your email is confirmed', 'Email подтверждён', '邮箱已确认', 'Votre e-mail est confirmé', 'آپ کی ای میل تصدیق شدہ ہے'),
 'body': {'ar': ['أصبح حسابك جاهزًا. هذه خطواتك:', '١) افتح التطبيق واختر الخدمة. ٢) أدخل بياناتك وارفع المستندات المطلوبة. ٣) نراجع طلبك ونتابعه مع الجهات الحكومية. ٤) نخبرك بكل مرحلة، وتصلك الفاتورة على بريدك.'],
          'en': ['Your account is ready. Here is what happens next:', '1) Open the app and choose the service. 2) Enter your details and upload the required documents. 3) We review your request and follow it with the authorities. 4) We update you at every stage, and your invoice arrives by email.'],
          'ru': ['Аккаунт готов. Дальше:', '1) Откройте приложение и выберите услугу. 2) Введите данные и загрузите документы. 3) Мы проверим заявку и поведём её в госорганах. 4) Сообщаем о каждом этапе, счёт придёт на email.'],
          'zh': ['您的账户已就绪。接下来：', '1) 打开应用并选择服务。2) 填写资料并上传所需文件。3) 我们审核并向政府部门办理。4) 每个阶段都会通知您，发票将发送到邮箱。'],
          'fr': ['Votre compte est prêt. La suite :', '1) Ouvrez l\'application et choisissez le service. 2) Saisissez vos informations et envoyez les documents. 3) Nous examinons et suivons votre demande auprès des autorités. 4) Nous vous informons à chaque étape, la facture arrive par e-mail.'],
          'ur': ['آپ کا اکاؤنٹ تیار ہے۔ آگے:', '۱) ایپ کھولیں اور سروس چنیں۔ ۲) تفصیلات درج کریں اور مطلوبہ دستاویزات اپ لوڈ کریں۔ ۳) ہم درخواست کا جائزہ لے کر سرکاری اداروں میں پیروی کرتے ہیں۔ ۴) ہر مرحلے پر اطلاع ملے گی، انوائس ای میل پر آئے گی۔']},
 'btn': tl('افتح التطبيق', 'Open the app', 'Открыть приложение', '打开应用', 'Ouvrir l\'application', 'ایپ کھولیں')}
T['app-request-received'] = {'kind': 'transactional', 'url': '{{ params.app_url }}', 'extra': 'ref',
 'subject': tl('استلمنا طلبك #{{ params.request_ref }} · تروثفول', 'We received your request #{{ params.request_ref }} · Truthful', 'Мы получили вашу заявку #{{ params.request_ref }} · Truthful', '我们已收到您的申请 #{{ params.request_ref }} · Truthful', 'Nous avons reçu votre demande #{{ params.request_ref }} · Truthful', 'ہمیں آپ کی درخواست #{{ params.request_ref }} مل گئی · ٹروتھفل'),
 'pre': tl('طلبك قيد المراجعة.', 'Your request is under review.', 'Ваша заявка на рассмотрении.', '您的申请正在审核中。', 'Votre demande est en cours d\'examen.', 'آپ کی درخواست زیرِ جائزہ ہے۔'),
 'title': tl('استلمنا طلبك', 'We received your request', 'Мы получили вашу заявку', '我们已收到您的申请', 'Nous avons reçu votre demande', 'ہمیں آپ کی درخواست مل گئی'),
 'body': {'ar': ['سيراجع فريقنا طلبك ويخبرك بالخطوة التالية. هذا يعني أن الطلب وصل إلينا، ولا يعني أنه قُدِّم للجهة الحكومية بعد.'],
          'en': ['Our team will review your request and tell you the next step. This means your request reached us; it has not been submitted to the authority yet.'],
          'ru': ['Наша команда рассмотрит заявку и сообщит о следующем шаге. Это значит, что заявка дошла до нас; в госорган она пока не подана.'],
          'zh': ['我们的团队将审核您的申请并告知下一步。这表示申请已送达我们，尚未提交给政府部门。'],
          'fr': ['Notre équipe examinera votre demande et vous indiquera la prochaine étape. Cela signifie que votre demande nous est parvenue ; elle n\'a pas encore été déposée auprès de l\'autorité.'],
          'ur': ['ہماری ٹیم آپ کی درخواست دیکھ کر اگلا مرحلہ بتائے گی۔ اس کا مطلب ہے کہ درخواست ہم تک پہنچ گئی ہے؛ ابھی متعلقہ سرکاری ادارے میں جمع نہیں ہوئی۔']},
 'btn': tl('تابع طلبك في التطبيق', 'Track your request in the app', 'Следить за заявкой в приложении', '在应用中跟踪申请', 'Suivre ma demande dans l\'application', 'ایپ میں درخواست دیکھیں')}
T['app-documents-needed'] = {'kind': 'transactional', 'url': '{{ params.app_url }}', 'extra': 'docs',
 'subject': tl('مستندات مطلوبة لطلبك #{{ params.request_ref }} · تروثفول', 'Documents needed for request #{{ params.request_ref }} · Truthful', 'Нужны документы по заявке #{{ params.request_ref }} · Truthful', '申请 #{{ params.request_ref }} 需要补充文件 · Truthful', 'Documents requis pour la demande #{{ params.request_ref }} · Truthful', 'درخواست #{{ params.request_ref }} کے لیے دستاویزات درکار ہیں · ٹروتھفل'),
 'pre': tl('نحتاج مستندات إضافية لمتابعة طلبك.', 'We need more documents to continue.', 'Для продолжения нужны документы.', '继续办理需要补充文件。', 'Il nous faut des documents pour continuer.', 'کارروائی جاری رکھنے کے لیے مزید دستاویزات چاہئیں۔'),
 'title': tl('نحتاج مستندات إضافية', 'We need more documents', 'Нужны дополнительные документы', '需要补充文件', 'Il nous faut des documents supplémentaires', 'مزید دستاویزات درکار ہیں'),
 'body': {'ar': ['لمتابعة طلبك نحتاج المستندات التالية. ارفعها من التطبيق وسنكمل مباشرة.'],
          'en': ['To continue your request we need the documents below. Upload them in the app and we will carry on right away.'],
          'ru': ['Чтобы продолжить, нам нужны документы ниже. Загрузите их в приложении, и мы сразу продолжим.'],
          'zh': ['为继续办理，我们需要以下文件。请在应用中上传，我们会立即继续。'],
          'fr': ['Pour poursuivre votre demande, il nous faut les documents ci-dessous. Envoyez-les dans l\'application et nous continuons aussitôt.'],
          'ur': ['درخواست آگے بڑھانے کے لیے نیچے دی گئی دستاویزات درکار ہیں۔ انہیں ایپ میں اپ لوڈ کریں، ہم فوراً کارروائی جاری رکھیں گے۔']},
 'btn': tl('ارفع المستندات في التطبيق', 'Upload in the app', 'Загрузить в приложении', '在应用中上传', 'Envoyer dans l\'application', 'ایپ میں اپ لوڈ کریں')}
CELL = {'tel': tl('الهاتف', 'Tel', 'Тел.', '电话', 'Tél.', 'فون'), 'wa': tl('واتساب', 'WhatsApp', 'WhatsApp', 'WhatsApp', 'WhatsApp', 'واٹس ایپ'),
        'mail': tl('البريد', 'Email', 'Email', '邮箱', 'E-mail', 'ای میل'), 'addr': tl('العنوان', 'Address', 'Адрес', '地址', 'Adresse', 'پتہ')}
REF = tl('رقم الطلب', 'Request no.', '№ заявки', '申请编号', 'N° de demande', 'درخواست نمبر')
DOCS = tl('المستندات المطلوبة', 'Documents needed', 'Нужные документы', '所需文件', 'Documents requis', 'درکار دستاویزات')
BANNER = 'https://truthfulclearance.com/email/footer-banner.jpg'
HEADER_BASE = 'https://app.truthfulclearance.com/email/header-%s.jpg'  # hosted with the web app (mobile/public/email)
HEADER_OF = {'welcome-confirm': 'welcome', 'app-welcome': 'welcome', 'app-confirmed': 'confirmed', 'request-received': 'request', 'app-request-received': 'request', 'app-documents-needed': 'docs', 'invoice': 'invoice', 'app-invoice': 'invoice'}  # everything else: the brand banner (dubai)
def app_footer(lang):
    def pill(label, href):
        return ('<td align="center" width="50%%" style="border:1px solid #ff991c;border-radius:12px"><a href="%s" style="display:block;padding:13px 6px;color:#ff991c;font-size:15px;line-height:1.3;font-weight:700;text-decoration:none;text-align:center">%s</a></td>') % (href, label)
    pills = [pill(CELL['tel'][lang], 'tel:+971525949522'), pill(CELL['wa'][lang], WA)]
    if lang in RTL: pills.reverse()
    btns = '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="width:100%%;table-layout:fixed"><tr>%s<td width="12" style="width:12px;font-size:0">&nbsp;</td>%s</tr></table>' % (pills[0], pills[1])
    line = 'margin:0;font-size:14px;line-height:1.9;text-align:center;color:#cfcfcf'
    info = ('<p style="%s"><a href="mailto:support@truthfulclearance.com" style="color:#ffffff;text-decoration:none;font-weight:600">support@<wbr>truthfulclearance.com</a></p>'
            '<p style="%s"><a href="https://www.google.com/maps/search/?api=1&query=Al+Qusais+Plaza+Dubai" style="color:#cfcfcf;text-decoration:none">Al Qusais Plaza, Dubai</a></p>'
            '<p dir="ltr" style="%s;color:%s;font-size:13px">+971 52 594 9522 &nbsp;·&nbsp; +971 58 514 4005</p>') % (line, line, line, MUT)
    return ('<tr><td style="padding:26px 22px 0">%s</td></tr><tr><td style="padding:14px 22px 0">%s</td></tr>') % (btns, info)

# Booking links stay on the current Brevo meeting pages until Rashid's own pages exist.
BOOK = ('https://meet.brevo.com/mahmoud-al-ahmad/office-visit', 'https://meet.brevo.com/mahmoud-al-ahmad/video-call')

def page(lang, name):
    t = T[name]; rtl = lang in RTL; d = 'rtl' if rtl else 'ltr'; al = 'right' if rtl else 'left'; ff = FONT[lang]
    marketing = t['kind'] == 'marketing'
    greet = '<p style="margin:0 0 14px;color:%s;font-size:16px;line-height:1.7">%s {{ contact.FIRSTNAME | default : "" }}</p>' % (TXT, HI[lang]) if name in ('request-received', 'followup', 'booking') else ''
    paras = ''.join('<p style="margin:0 0 14px;color:%s;font-size:16px;line-height:1.8">%s</p>' % (TXT, p) for p in t['body'][lang])
    extra = ''
    if t['extra'] == 'invoice':
        lab = {'ar': ('رقم الفاتورة', 'المبلغ المستحق', 'الطلب'), 'en': ('Invoice no.', 'Amount due', 'Request'), 'ru': ('№ счёта', 'К оплате', 'Запрос'), 'zh': ('发票编号', '应付金额', '请求'), 'fr': ('N° de facture', 'Montant dû', 'Demande'), 'ur': ('انوائس نمبر', 'واجب الادا رقم', 'درخواست')}[lang]
        title_var = '{{ params.request_title_ar }}' if lang == 'ar' else '{{ params.request_title_en }}'
        row = lambda k, v: '<tr><td style="padding:10px 0;border-bottom:1px solid #262626;color:%s;font-size:14px;text-align:%s">%s</td><td style="padding:10px 0;border-bottom:1px solid #262626;color:#fff;font-size:15px;font-weight:700;text-align:%s" dir="ltr">%s</td></tr>' % (MUT, al, k, 'left' if rtl else 'right', v)
        extra = '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:6px 0 18px;table-layout:fixed;word-break:break-word">%s%s%s</table>' % (row(lab[2], title_var), row(lab[0], '{{ params.invoice_number }}'), row(lab[1], '{{ params.amount }}'))
    if t['extra'] == 'ref':
        extra = '<div style="margin:6px 0 18px;padding:14px 16px;border-radius:14px;background:#141414;border:1px solid #2a2a2a;color:#fff;font-size:15px"><span style="color:%s;font-size:13px">%s</span> <b dir="ltr" style="unicode-bidi:isolate">#{{ params.request_ref }}</b><div style="margin-top:6px;color:%s;font-size:14px">{{ params.request_title_%s }}</div></div>' % (MUT, REF[lang], TXT, 'ar' if lang == 'ar' else 'en')
    if t['extra'] == 'docs':
        extra = '<div style="margin:6px 0 18px;padding:14px 16px;border-radius:14px;background:#141414;border:1px solid #2a2a2a"><div style="color:%s;font-size:13px;margin-bottom:8px">%s #{{ params.request_ref }}</div><div style="color:#fff;font-size:15px;line-height:1.9;white-space:pre-line;font-weight:700">{{ params.documents }}</div></div>' % (MUT, DOCS[lang])
    book_btn = ''
    if t['extra'] == 'booking':
        extra = '<div style="margin:6px 0 20px;padding:16px 18px;border-radius:14px;background:#15110c;border:1px solid #4a3418"><div style="font-size:14px;color:%s;font-weight:700">%s: <span dir="ltr" style="unicode-bidi:isolate;color:#ffc46b">{{ contact.SERVICE }}</span></div><div style="font-size:13px;color:%s;margin-top:6px;line-height:1.7">%s</div><div style="font-size:13px;color:%s;line-height:1.7">%s</div></div>' % ('#ffc46b', t['svc'][lang], TXT, t['hours'][lang], TXT, t['place'][lang])
        book_btn = '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:6px 0 10px"><tr><td style="background:%s;border-radius:12px" align="center"><a href="%s" style="display:block;padding:16px 12px;color:#0a0a0a;font-size:16px;font-weight:700;text-decoration:none;font-family:%s">%s</a></td></tr><tr><td height="10" style="font-size:0;line-height:0">&nbsp;</td></tr><tr><td style="border:1px solid %s;border-radius:12px" align="center"><a href="%s" style="display:block;padding:15px 12px;color:%s;font-size:16px;font-weight:700;text-decoration:none;font-family:%s">%s</a></td></tr></table><p style="margin:10px 0 0;color:%s;font-size:13px;line-height:1.8">%s</p>' % (OR, BOOK[0], ff, t['btn'][lang], OR, BOOK[1], OR, ff, t['btn2'][lang], MUT, t['note'][lang])
    btn = '<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:22px 0 8px;width:100%%"><tr><td align="center" style="background:%s;border-radius:14px"><a href="%s" style="display:block;padding:16px 20px;color:#0a0a0a;font-size:17px;line-height:1.4;font-weight:700;text-align:center;text-decoration:none;font-family:%s">%s</a></td></tr></table>' % (OR, t['url'], ff, t['btn'][lang])
    soc = ' &nbsp;·&nbsp; '.join('<a href="%s" style="color:%s;text-decoration:none;font-size:15px;font-weight:600">%s</a>' % (u, OR, n) for n, u in SOC)
    why = S['why_m' if marketing else 'why_t'][lang]
    unsub = '<p style="margin:12px 0 0"><a href="{{ unsubscribe }}" style="color:%s;font-size:13px">%s</a></p>' % (MUT, S['unsub'][lang]) if marketing else ''
    foot = app_footer(lang)
    return f'''<!DOCTYPE html>
<html lang="{lang}" dir="{d}" xmlns="http://www.w3.org/1999/xhtml">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&family=Noto+Nastaliq+Urdu:wght@400;700&family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet"><title>{html.escape(t['subject'][lang], quote=False)}</title></head>
<body style="margin:0;padding:0;background:{BG};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:{BG}">{t['pre'][lang]}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:{BG}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:{CARD};border:1px solid #2a2a2a;border-radius:20px;font-family:{ff};direction:{d};text-align:{al}">
<tr><td style="padding:0"><a href="{SITE}"><img src="{HEADER_BASE % HEADER_OF.get(name, 'dubai')}" width="600" alt="{S['brand'][lang]} · {S['tag'][lang]}" style="display:block;width:100%;max-width:600px;height:auto;border:0;border-radius:19px 19px 0 0"></a></td></tr>
<tr><td style="padding:26px 22px 0"><h1 style="margin:0 0 16px;font-size:26px;line-height:1.4;color:#ffffff;font-weight:800">{t['title'][lang]}</h1>{greet}{paras}{extra}{book_btn if t['extra']=='booking' else btn}</td></tr>
<tr><td style="padding:22px 22px 0"><p style="margin:0;color:{TXT};font-size:15px">{S['regards'][lang]}</p><p style="margin:6px 0 0;color:#fff;font-size:20px;font-weight:800">{S['team'][lang]}</p><div style="width:64px;height:3px;background:{OR};margin:14px 0 0;border-radius:2px"></div></td></tr>
{foot}
<tr><td style="padding:22px 22px 0"><p style="margin:0;color:{MUT};font-size:12px;line-height:1.8">{S['disc'][lang]}</p></td></tr>
<tr><td style="padding:22px 22px 0" align="center">{soc}</td></tr>
<tr><td style="padding:18px 22px 30px;text-align:center"><p style="margin:0;color:{MUT};font-size:12px;line-height:1.7">{why}</p><p style="margin:6px 0 0;color:#6f6f6f;font-size:12px">{S['addr'][lang]}</p>{unsub}</td></tr>
</table></td></tr></table></body></html>
'''

def signature(lang):
    rtl = lang in RTL
    return '<table role="presentation" cellpadding="0" cellspacing="0" dir="%s" style="font-family:%s"><tr><td><a href="%s"><img src="%s" width="520" alt="%s" style="display:block;border:0;max-width:100%%;height:auto"></a></td></tr></table>' % ('rtl' if rtl else 'ltr', FONT[lang], SITE, IMG, html.escape(S['alt'][lang]))

os.makedirs(ROOT, exist_ok=True)
n = 0
for lang in LANGS:
    os.makedirs(os.path.join(ROOT, lang), exist_ok=True)
    for name in T:
        open(os.path.join(ROOT, lang, name + '.html'), 'w', encoding='utf-8').write(page(lang, name)); n += 1
open(os.path.join(ROOT, 'signature.html'), 'w', encoding='utf-8').write('<!-- Paste into Gmail / Brevo default signature. Image is hosted at %s -->\n%s\n' % (IMG, signature('en')))
print('templates', n)
