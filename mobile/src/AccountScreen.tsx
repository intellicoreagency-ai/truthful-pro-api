/**
 * My Account — glass redesign. Overview (photo, identity, shortcuts, settings list) and sections:
 * personal, company, saved documents, favourites, notifications, security & privacy, language.
 * Fixed: notifications showed 0 even when a request needed action; Saved documents could not be opened;
 * an invalid email was stored silently; delete confirmation now looks destructive.
 */
import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,BackHandler,Image,StyleSheet,View,Switch} from 'react-native';
import {ScalePressable} from './ui/Premium';
import {Icon,type IconName} from './Icons';
import {officialLogo} from './ReferenceUI';
import {Txt} from './ui/Txt';
import {GlassButton,GlassCard,GlassField,GlassScreen,Note,ScreenHeader,g,rowFor,useReduceTransparency} from './ui/Glass';
import {ScrollView} from './navigation/TabBarLayout';
import {colors,layout,radius,space,type} from './theme';
import {chooseAccountPhoto,type AccountData} from './accountStorage';
import {LANGS,LANG_INFO,pick,isRTL} from './i18n';
import {apiEnabled,deleteRemoteFile,hasSession,listAccountDocuments,listVault,me,setStatusEmails,uploadVault} from './api';
import {WaLink} from './WaLink';
import {PhoneField} from './ui/PhoneField';
import {attachClientDocument,getBytes,previewFile} from './clientStorage';
import type {ClientFile,RequestAlert} from './clientModel';
import type {SyncStatus} from './dashboard/DashboardScreen';

type Language=import('./i18n').Lang;
type Section='personal'|'company'|'documents'|'notifications'|'security'|'language'|'favorites';
type Field='name'|'email'|'phone'|'company'|'license';
const EMAIL=/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

const ui={
  ar:{
    title:'حسابي',guest:'ضيف',member:'عميل',individual:'عميل أفراد',business:'عميل شركات',local:'ضيف: على هذا الجهاز فقط',linked:'حساب مرتبط',
    person:'بياناتي الشخصية',personHint:'عرض وتحديث بياناتك ومعلومات التواصل',
    company:'بيانات الشركة',companyHint:'إدارة معلومات شركتك',
    docs:'المستندات المحفوظة',docsHint:'ملفات معاملاتك ومسوداتك',
    notifications:'الإشعارات',notificationsHint:'تنبيهات حالة الطلبات والتحديثات',
    security:'الأمان والخصوصية',securityHint:'الشروط والخصوصية وبياناتك',
    language:'اللغة',requests:'طلباتي',favorites:'المفضلة',exit:'الخروج من صفحة الحساب',back:'رجوع إلى حسابي',
    addPhoto:'إضافة صورة شخصية',changePhoto:'تغيير الصورة الشخصية',removePhoto:'إزالة الصورة الشخصية',
    photoSize:'حجم الصورة يتجاوز ٢ ميغابايت. اختر صورة أصغر.',photoFormat:'اختر صورة بصيغة JPG أو PNG أو WebP.',
    photoError:'تعذّر فتح الصورة. جرّب صورة أخرى.',photoPermission:'اسمح للتطبيق بالوصول إلى الصور من إعدادات الجهاز لاختيار صورة.',storageError:'تعذّر الحفظ على هذا الجهاز.',
    save:'حفظ',saved:'تم الحفظ على هذا الجهاز.',emptyDocs:'لا توجد مستندات محفوظة بعد.',
    emptyNotifications:'لا توجد إشعارات جديدة.',emptyFavorites:'لم تضف أي خدمة إلى المفضلة.',openRequests:'فتح طلباتي',
    browse:'تصفّح الخدمات',settings:'إعدادات الحساب',
    privacy:'أنت تتصفح كضيف: تُحفظ صورتك وبياناتك على هذا الجهاز فقط. سجّل الدخول برقم جوالك لإرسال الطلبات ومتابعتها.',
    terms:'شروط الاستخدام',policy:'سياسة الخصوصية',exportData:'تصدير بياناتي',deleteAccount:'حذف حسابي',deleteWarn:'سيُحذف حسابك وطلباتك ومستنداتك نهائياً ولا يمكن التراجع.',deletePassword:'كلمة المرور (إن لم تسجّل الدخول حديثاً)',deletePasswordHint:'لحمايتك، قد يطلب الخادم كلمة المرور أو تسجيل دخول حديثاً قبل الحذف النهائي.',deleteConfirm:'نعم، احذف كل شيء',cancel:'إلغاء',signOut:'تسجيل الخروج',working:'جارٍ التنفيذ…',exported:'تم تجهيز نسخة من بياناتك.',failed:'تعذّر التنفيذ. تحقق من الاتصال وحاول مجدداً.',signedInNote:'حسابك مرتبط بالخادم. لك حق الاطلاع على بياناتك وتصحيحها وحذفها.',
    name:'الاسم الكامل',email:'البريد الإلكتروني',phone:'رقم الهاتف',companyName:'اسم الشركة',license:'رقم الرخصة',
    emailInvalid:'أدخل بريداً إلكترونياً صحيحاً، مثل name@example.com.',emailSent:'أرسلنا رسالة ترحيب إلى بريدك، يرجى تأكيده.',emailServerError:'تعذر حفظ البريد على الخادم.',
    selected:'محددة',
  },
  en:{
    title:'My Account',guest:'Guest',member:'Client',individual:'Individual client',business:'Company client',local:'Guest: this device only',linked:'Linked account',
    person:'Personal Information',personHint:'View and update your contact details',
    company:'Company Information',companyHint:'Manage your company details',
    docs:'Saved Documents',docsHint:'Files from your requests and drafts',
    notifications:'Notifications',notificationsHint:'Request updates and alerts',
    security:'Security & Privacy',securityHint:'Terms, privacy and your data',
    language:'Language',requests:'My Requests',favorites:'Favorites',exit:'Leave Account',back:'Back to My Account',
    addPhoto:'Add profile photo',changePhoto:'Change profile photo',removePhoto:'Remove profile photo',
    photoSize:'Choose a photo under 2 MB.',photoFormat:'Choose a JPG, PNG or WebP image.',
    photoError:'Could not open the photo. Try a different image.',photoPermission:'Allow access to your photos in Settings to choose a picture.',storageError:'Could not save to this device.',
    save:'Save',saved:'Saved on this device.',emptyDocs:'No saved documents yet.',
    emptyNotifications:'No new notifications.',emptyFavorites:'You haven’t added any favorite services.',openRequests:'Open My Requests',
    browse:'Browse Services',settings:'Account Settings',
    privacy:'You are browsing as a guest: your profile and photo are stored on this device only. Sign in with your mobile number to send and track requests.',
    terms:'Terms of Use',policy:'Privacy Policy',exportData:'Export my data',deleteAccount:'Delete my account',deleteWarn:'Your account, requests and documents will be permanently deleted. This cannot be undone.',deletePassword:'Password (if you did not sign in recently)',deletePasswordHint:'For your protection, the server may require your password or a recent sign-in before permanent deletion.',deleteConfirm:'Yes, delete everything',cancel:'Cancel',signOut:'Sign out',working:'Working…',exported:'A copy of your data is ready.',failed:'Could not complete. Check your connection and try again.',signedInNote:'Your account is linked to our server. You can access, correct and delete your data.',
    name:'Full name',email:'Email address',phone:'Phone number',companyName:'Company name',license:'Trade licence number',
    emailInvalid:'Enter a valid email address, like name@example.com.',emailSent:'We sent a welcome email: please confirm your address.',emailServerError:'Could not save the email on the server.',
    selected:'selected',
  },
  ru:{
    title:'Мой профиль',guest:'Гость',member:'Клиент',individual:'Частный клиент',business:'Корпоративный клиент',local:'Гость: только на этом устройстве',linked:'Аккаунт подключён',
    person:'Личные данные',personHint:'Просмотр и изменение контактов',
    company:'Данные компании',companyHint:'Управление данными компании',
    docs:'Сохранённые документы',docsHint:'Файлы ваших заявок и черновиков',
    notifications:'Уведомления',notificationsHint:'Обновления по заявкам',
    security:'Безопасность и конфиденциальность',securityHint:'Условия, конфиденциальность и ваши данные',
    language:'Язык',requests:'Мои заявки',favorites:'Избранное',exit:'Выйти из профиля',back:'Назад в профиль',
    addPhoto:'Добавить фото',changePhoto:'Сменить фото',removePhoto:'Удалить фото',
    photoSize:'Выберите фото до 2 МБ.',photoFormat:'Выберите изображение JPG, PNG или WebP.',
    photoError:'Не удалось открыть фото. Попробуйте другое изображение.',photoPermission:'Разрешите доступ к фото в настройках устройства, чтобы выбрать снимок.',storageError:'Не удалось сохранить на этом устройстве.',
    save:'Сохранить',saved:'Сохранено на этом устройстве.',emptyDocs:'Сохранённых документов пока нет.',
    emptyNotifications:'Новых уведомлений нет.',emptyFavorites:'Вы ещё не добавили услуги в избранное.',openRequests:'Открыть мои заявки',
    browse:'Перейти к услугам',settings:'Настройки аккаунта',
    privacy:'Вы просматриваете как гость: профиль и фото хранятся только на этом устройстве. Войдите по номеру телефона, чтобы отправлять и отслеживать заявки.',
    terms:'Условия',policy:'Конфиденциальность',exportData:'Выгрузить мои данные',deleteAccount:'Удалить аккаунт',deleteWarn:'Аккаунт, заявки и документы будут удалены навсегда. Это действие нельзя отменить.',deletePassword:'Пароль (если вы входили давно)',deletePasswordHint:'Для вашей защиты сервер может потребовать пароль или недавний вход перед окончательным удалением.',deleteConfirm:'Да, удалить всё',cancel:'Отмена',signOut:'Выйти',working:'Выполняется…',exported:'Копия ваших данных готова.',failed:'Не удалось выполнить. Проверьте соединение и повторите.',signedInNote:'Ваш аккаунт связан с нашим сервером. Вы можете просматривать, исправлять и удалять свои данные.',
    name:'Полное имя',email:'Эл. почта',phone:'Телефон',companyName:'Название компании',license:'Номер торговой лицензии',
    emailInvalid:'Введите корректный адрес, например name@example.com.',emailSent:'Мы отправили приветственное письмо — подтвердите адрес.',emailServerError:'Не удалось сохранить e-mail на сервере.',
    selected:'выбрано',
  },
  zh:{
    title:'我的账户',guest:'访客',member:'客户',individual:'个人客户',business:'企业客户',local:'访客：仅限本设备',linked:'已关联账户',
    person:'个人信息',personHint:'查看并更新联系方式',
    company:'公司信息',companyHint:'管理公司信息',
    docs:'已保存文件',docsHint:'您的申请和草稿中的文件',
    notifications:'通知',notificationsHint:'申请更新与提醒',
    security:'安全与隐私',securityHint:'条款、隐私及您的数据',
    language:'语言',requests:'我的申请',favorites:'收藏',exit:'退出账户',back:'返回我的账户',
    addPhoto:'添加头像',changePhoto:'更换头像',removePhoto:'删除头像',
    photoSize:'请选择小于 2 MB 的照片。',photoFormat:'请选择 JPG、PNG 或 WebP 图片。',
    photoError:'无法打开照片，请换一张图片。',photoPermission:'请在设备设置中允许访问照片后再选择图片。',storageError:'无法保存到本设备。',
    save:'保存',saved:'已保存到本设备。',emptyDocs:'暂无已保存文件。',
    emptyNotifications:'暂无新通知。',emptyFavorites:'您还没有收藏任何服务。',openRequests:'打开我的申请',
    browse:'浏览服务',settings:'账户设置',
    privacy:'您正以访客身份浏览：资料和照片仅保存在本设备上。使用手机号登录即可发送和跟踪申请。',
    terms:'使用条款',policy:'隐私政策',exportData:'导出我的数据',deleteAccount:'删除我的账户',deleteWarn:'您的账户、申请和文件将被永久删除，且无法恢复。',deletePassword:'密码（如您并非最近登录）',deletePasswordHint:'为保护您，服务器可能要求输入密码或重新登录后才能永久删除。',deleteConfirm:'是，全部删除',cancel:'取消',signOut:'退出登录',working:'处理中…',exported:'您的数据副本已准备好。',failed:'未能完成，请检查网络后重试。',signedInNote:'您的账户已与我们的服务器关联。您可以查看、更正和删除您的数据。',
    name:'全名',email:'电子邮箱',phone:'电话',companyName:'公司名称',license:'营业执照编号',
    emailInvalid:'请输入有效邮箱，例如 name@example.com。',emailSent:'我们已发送欢迎邮件，请确认您的邮箱。',emailServerError:'无法在服务器上保存邮箱。',
    selected:'已选择',
  },
  fr:{
    title:'Mon compte',guest:'Invité',member:'Client',individual:'Client particulier',business:'Client entreprise',local:'Invité : cet appareil uniquement',linked:'Compte lié',
    person:'Informations personnelles',personHint:'Consulter et modifier vos coordonnées',
    company:'Informations de la société',companyHint:'Gérer les informations de votre société',
    docs:'Documents enregistrés',docsHint:'Fichiers de vos demandes et brouillons',
    notifications:'Notifications',notificationsHint:'Mises à jour et alertes',
    security:'Sécurité et confidentialité',securityHint:'Conditions, confidentialité et données',
    language:'Langue',requests:'Mes demandes',favorites:'Favoris',exit:'Quitter le compte',back:'Retour à mon compte',
    addPhoto:'Ajouter une photo',changePhoto:'Changer la photo',removePhoto:'Supprimer la photo',
    photoSize:'Choisissez une photo de moins de 2 Mo.',photoFormat:'Choisissez une image JPG, PNG ou WebP.',
    photoError:'Impossible d’ouvrir la photo. Essayez une autre image.',photoPermission:'Autorisez l’accès aux photos dans les Réglages pour choisir une image.',storageError:'Enregistrement impossible sur cet appareil.',
    save:'Enregistrer',saved:'Enregistré sur cet appareil.',emptyDocs:'Aucun document enregistré pour le moment.',
    emptyNotifications:'Aucune nouvelle notification.',emptyFavorites:'Vous n’avez encore aucun service favori.',openRequests:'Ouvrir mes demandes',
    browse:'Voir les services',settings:'Paramètres du compte',
    privacy:'Vous naviguez en invité : votre profil et votre photo restent sur cet appareil. Connectez-vous avec votre numéro de mobile pour envoyer et suivre vos demandes.',
    terms:'Conditions',policy:'Confidentialité',exportData:'Exporter mes données',deleteAccount:'Supprimer mon compte',deleteWarn:'Votre compte, vos demandes et vos documents seront définitivement supprimés. Action irréversible.',deletePassword:'Mot de passe (si connexion non récente)',deletePasswordHint:'Pour votre protection, le serveur peut exiger votre mot de passe ou une connexion récente avant la suppression définitive.',deleteConfirm:'Oui, tout supprimer',cancel:'Annuler',signOut:'Se déconnecter',working:'En cours…',exported:'Une copie de vos données est prête.',failed:'Échec. Vérifiez votre connexion et réessayez.',signedInNote:'Votre compte est relié à notre serveur. Vous pouvez consulter, corriger et supprimer vos données.',
    name:'Nom complet',email:'Adresse e-mail',phone:'Téléphone',companyName:'Nom de la société',license:'N° de licence commerciale',
    emailInvalid:'Saisissez une adresse valide, par ex. name@example.com.',emailSent:'Nous avons envoyé un e-mail de bienvenue : confirmez votre adresse.',emailServerError:'Impossible d’enregistrer l’e-mail sur le serveur.',
    selected:'sélectionné',
  },
  ur:{
    title:'میرا اکاؤنٹ',guest:'مہمان',member:'صارف',individual:'انفرادی صارف',business:'کمپنی صارف',local:'مہمان: صرف اسی ڈیوائس پر',linked:'منسلک اکاؤنٹ',
    person:'ذاتی معلومات',personHint:'اپنی رابطہ تفصیلات دیکھیں اور اپ ڈیٹ کریں',
    company:'کمپنی کی معلومات',companyHint:'اپنی کمپنی کی تفصیلات کا انتظام کریں',
    docs:'محفوظ دستاویزات',docsHint:'آپ کی درخواستوں اور مسودوں کی فائلیں',
    notifications:'اطلاعات',notificationsHint:'درخواستوں کی تازہ کاری اور اطلاعات',
    security:'سکیورٹی اور رازداری',securityHint:'شرائط، رازداری اور آپ کا ڈیٹا',
    language:'زبان',requests:'میری درخواستیں',favorites:'پسندیدہ',exit:'اکاؤنٹ سے باہر نکلیں',back:'میرے اکاؤنٹ پر واپس',
    addPhoto:'تصویر شامل کریں',changePhoto:'تصویر بدلیں',removePhoto:'تصویر ہٹائیں',
    photoSize:'2 MB سے کم کی تصویر منتخب کریں۔',photoFormat:'JPG، PNG یا WebP تصویر منتخب کریں۔',
    photoError:'تصویر نہیں کھل سکی۔ کوئی دوسری تصویر آزمائیں۔',photoPermission:'تصویر منتخب کرنے کے لیے سیٹنگز میں فوٹوز تک رسائی کی اجازت دیں۔',storageError:'اس ڈیوائس پر محفوظ نہیں ہو سکا۔',
    save:'محفوظ کریں',saved:'اس ڈیوائس پر محفوظ ہو گیا۔',emptyDocs:'ابھی کوئی دستاویز محفوظ نہیں۔',
    emptyNotifications:'کوئی نئی اطلاع نہیں۔',emptyFavorites:'آپ نے ابھی تک کوئی پسندیدہ سروس شامل نہیں کی۔',openRequests:'میری درخواستیں کھولیں',
    browse:'خدمات دیکھیں',settings:'اکاؤنٹ کی سیٹنگز',
    privacy:'آپ مہمان کے طور پر براؤز کر رہے ہیں: آپ کا پروفائل اور تصویر صرف اسی ڈیوائس پر محفوظ ہیں۔ درخواستیں بھیجنے اور ان کی پیروی کے لیے اپنے موبائل نمبر سے سائن اِن کریں۔',
    terms:'شرائط',policy:'رازداری',exportData:'میرا ڈیٹا برآمد کریں',deleteAccount:'میرا اکاؤنٹ حذف کریں',deleteWarn:'آپ کا اکاؤنٹ، درخواستیں اور دستاویزات مستقل طور پر حذف ہو جائیں گی۔ اسے واپس نہیں کیا جا سکتا۔',deletePassword:'پاس ورڈ (اگر حال ہی میں سائن ان نہیں کیا)',deletePasswordHint:'آپ کی حفاظت کے لیے سرور مستقل حذف سے پہلے پاس ورڈ یا حالیہ سائن ان مانگ سکتا ہے۔',deleteConfirm:'ہاں، سب حذف کریں',cancel:'منسوخ کریں',signOut:'سائن آؤٹ',working:'کارروائی جاری ہے…',exported:'آپ کے ڈیٹا کی ایک کاپی تیار ہے۔',failed:'مکمل نہیں ہو سکا۔ اپنا انٹرنیٹ دیکھیں اور دوبارہ کوشش کریں۔',signedInNote:'آپ کا اکاؤنٹ ہمارے سرور سے منسلک ہے۔ آپ اپنا ڈیٹا دیکھ، درست اور حذف کر سکتے ہیں۔',
    name:'پورا نام',email:'ای میل',phone:'فون',companyName:'کمپنی کا نام',license:'تجارتی لائسنس نمبر',
    emailInvalid:'درست ای میل درج کریں، مثلاً name@example.com۔',emailSent:'ہم نے آپ کو خوش آمدیدی ای میل بھیجی ہے: اپنا پتہ تصدیق کریں۔',emailServerError:'ای میل سرور پر محفوظ نہیں ہو سکی۔',
    selected:'منتخب',
  },
};

type Props={
  lang:Language;account:AccountData;update:(data:Partial<AccountData>)=>boolean;requests:number;
  documents:{key:string;name:string}[];favorites:{id:string;label:string}[];
  alerts:RequestAlert[];alertSync:SyncStatus;onRefreshAlerts:()=>Promise<void>;
  showNotifications?:boolean;onAlert:(id:string)=>void;
  onFavorite:(id:string)=>void;onRequests:()=>void;onBrowse:()=>void;onLanguage:(lang:Language)=>void;onLeave:()=>void;
  signedIn:boolean;onLegal:(kind:'terms'|'privacy')=>void;onExport:()=>Promise<boolean>;onDelete:(password?:string)=>Promise<boolean>;onSignOut:()=>Promise<void>;
  onEmail?:(email:string)=>Promise<void>;
};

export function AccountScreen({lang,account,update,requests,documents,favorites,alerts,alertSync,onRefreshAlerts,showNotifications,onAlert,onFavorite,onRequests,onBrowse,onLanguage,onLeave,signedIn,onLegal,onExport,onDelete,onSignOut,onEmail}:Props){
  const ar=isRTL(lang),row=rowFor(lang),forward:IconName=ar?'back':'next';
  const t=pick(ui,lang);
  const reduce=useReduceTransparency();
  const [section,setSection]=useState<Section|null>(showNotifications?'notifications':null);
  const attention=alerts.filter(a=>a.actionRequired).length;
  const [edits,setEdits]=useState<Partial<Record<Field,string>>>({});
  const [message,setMessage]=useState('');
  const [photoMessage,setPhotoMessage]=useState('');
  const [photoFailed,setPhotoFailed]=useState(false);
  const [privacyMsg,setPrivacyMsg]=useState('');
  const [confirmDelete,setConfirmDelete]=useState(false);
  const [deletePw,setDeletePw]=useState('');
  const [working,setWorking]=useState(false);
  const run=async(f:()=>Promise<boolean|void>,ok?:string)=>{setWorking(true);setPrivacyMsg(t.working);try{const r=await f();setPrivacyMsg(r===false?t.failed:ok??'')}catch{setPrivacyMsg(t.failed)}finally{setWorking(false);setConfirmDelete(false)}};
  const scroll=useRef<React.ComponentRef<typeof ScrollView>>(null);
  const pickerPending=useRef(false);

  const open=(next:Section|null)=>{setEdits({});setMessage('');setSection(next);scroll.current?.scrollTo({y:0,animated:false})};
  useEffect(()=>{
    if(!section)return;
    const sub=BackHandler.addEventListener('hardwareBackPress',()=>{open(null);return true});
    return ()=>sub.remove();
  },[section]);
  const pickPhoto=async()=>{
    if(pickerPending.current)return;
    pickerPending.current=true;setPhotoMessage('');
    try{
      const photo=await chooseAccountPhoto();
      if(photo){if(update({photo})){setPhotoFailed(false);setPhotoMessage(t.saved)}else setPhotoMessage(t.storageError)}
    }catch(error){
      const reason=error instanceof Error?error.message:'';
      setPhotoMessage(reason==='permission'?t.photoPermission:reason==='format'?t.photoFormat:reason==='size'?t.photoSize:t.photoError);
    }finally{pickerPending.current=false}
  };
  const sections:Record<Section,{title:string;description:string;icon:IconName}>={
    personal:{title:t.person,description:t.personHint,icon:'user'},
    company:{title:t.company,description:t.companyHint,icon:'places'},
    documents:{title:t.docs,description:t.docsHint,icon:'folder'},
    notifications:{title:t.notifications,description:t.notificationsHint,icon:'bell'},
    security:{title:t.security,description:t.securityHint,icon:'shield'},
    language:{title:t.language,description:LANG_INFO[lang].native,icon:'globe'},
    favorites:{title:t.favorites,description:'',icon:'star'},
  };
  const fields:readonly [Field,string][]=section==='company'?[['company',t.companyName],['license',t.license]]:[['name',t.name],['email',t.email],['phone',t.phone]];
  const saveFields=()=>{
    const mail=(edits.email??'').trim();
    if(edits.email!==undefined&&mail&&!EMAIL.test(mail)){setMessage(t.emailInvalid);return}
    const ok=update(edits);setMessage(ok?t.saved:t.storageError);
    if(ok&&signedIn&&onEmail&&mail)void onEmail(mail).then(()=>setMessage(t.emailSent)).catch(()=>setMessage(t.emailServerError));
  };
  const shortcut=(label:string,value:number,icon:IconName,onPress:()=>void,alert=false)=>
    <ScalePressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label}, ${value}`} style={[styles.shortcut,alert&&styles.shortcutAlert]}>
      <Icon name={icon} size={22} color={alert?'#76592A':colors.brand}/>
      <Txt lang={lang} bold style={styles.count}>{String(value)}</Txt>
      <Txt lang={lang} style={styles.shortcutName}>{label}</Txt>
    </ScalePressable>;
  const menuRow=(key:Section,last:boolean)=>{const item=sections[key];const badge=key==='notifications'&&attention>0;
    return <ScalePressable key={key} onPress={()=>open(key)} accessibilityRole="button" accessibilityLabel={item.title+(badge?`, ${attention}`:'')}
      style={[styles.menuItem,{flexDirection:row},last&&g.noBorder]}>
      <View style={styles.menuIcon}><Icon name={item.icon} size={20} color={colors.brand}/></View>
      <View style={g.flex1}><Txt lang={lang} bold style={styles.label}>{item.title}</Txt><Txt lang={lang} style={g.meta}>{item.description}</Txt></View>
      {badge&&<View style={styles.badgeCount}><Txt lang={lang} bold style={styles.badgeCountText}>{String(attention)}</Txt></View>}
      <Icon name={forward} size={16} color={colors.muted}/>
    </ScalePressable>};
  const menu=['personal','company','documents','notifications','security','language'] as const;

  return <GlassScreen scrollRef={scroll}>
    <ScreenHeader lang={lang} title={section?sections[section].title:t.title} backLabel={t.back} onBack={section?()=>open(null):undefined}
      trailing={!section?<Image source={officialLogo} style={styles.logo} accessible={false}/>:undefined}/>

    {!section?<>
      <GlassCard reduce={reduce}>
        <View style={[styles.identity,{flexDirection:row}]}>
          <ScalePressable accessibilityRole="button" accessibilityLabel={account.photo?t.changePhoto:t.addPhoto} style={styles.avatarButton} onPress={pickPhoto}>
            <View style={styles.avatar}>
              {account.photo&&!photoFailed?<Image key={account.photo} source={{uri:account.photo}} style={styles.photo}
                onError={()=>{setPhotoFailed(true);setPhotoMessage(t.photoError)}} accessible={false}/>:<Icon name="user" size={34} color={colors.brand}/>}
            </View>
            <View style={styles.camera}><Icon name="camera" size={16} color="#FFFFFF"/></View>
          </ScalePressable>
          <View style={[g.flex1,styles.identityText]}>
            <Txt lang={lang} bold style={styles.name} numberOfLines={2}>{account.name||(signedIn?t.member:t.guest)}</Txt>
            <Txt lang={lang} style={g.meta}>{account.company?t.business:t.individual}</Txt>
            <View style={[styles.pill,{flexDirection:row,alignSelf:ar?'flex-end':'flex-start'}]}>
              <Icon name="shield" size={13} color={colors.brand}/>
              <Txt lang={lang} bold style={styles.pillText}>{signedIn?t.linked:t.local}</Txt>
            </View>
          </View>
        </View>
        {!!photoMessage&&<View accessibilityLiveRegion="polite"><Txt lang={lang} style={g.meta}>{photoMessage}</Txt></View>}
      </GlassCard>

      <View style={[styles.shortcuts,{flexDirection:row}]}>
        {shortcut(t.favorites,favorites.length,'star',()=>open('favorites'))}
        {shortcut(t.requests,requests,'file',onRequests)}
        {shortcut(t.notifications,attention,'bell',()=>open('notifications'),attention>0)}
      </View>

      <GlassCard reduce={reduce}>
        <View>{menu.map((key,i)=>menuRow(key,i===menu.length-1))}</View>
      </GlassCard>

      <ScalePressable accessibilityRole="button" onPress={onLeave} style={[styles.exit,{flexDirection:row}]}>
        <Icon name="power" size={19} color={colors.danger}/><Txt lang={lang} bold style={styles.exitText}>{t.exit}</Txt>
      </ScalePressable>
    </>:<GlassCard reduce={reduce}>
      {(section==='personal'||section==='company')&&<>
        {fields.map(([key,label])=>key==='phone'
          ?<PhoneField key={key} lang={lang} label={label} value={edits[key]??account[key]}
            onChangeText={value=>setEdits(previous=>({...previous,[key]:value}))}/>
          :<GlassField key={key} lang={lang} label={label} value={edits[key]??account[key]}
            onChangeText={value=>setEdits(previous=>({...previous,[key]:value}))} autoCapitalize={key==='email'?'none':'sentences'}
            keyboardType={key==='email'?'email-address':'default'}/>)}
        <GlassButton lang={lang} primary label={t.save} onPress={saveFields}/>
        {section==='personal'&&account.photo!==''&&<GlassButton lang={lang} icon="close" label={t.removePhoto} onPress={()=>{
          if(update({photo:''})){setPhotoFailed(false);setPhotoMessage('');setMessage(t.saved)}else setMessage(t.storageError)}}/>}
        {!!message&&<View accessibilityLiveRegion="polite"><Note lang={lang} tone={message===t.emailInvalid||message===t.storageError||message===t.emailServerError?'danger':'success'}>{message}</Note></View>}
      </>}

      {section==='documents'&&<AccountDocuments lang={lang} local={documents} signedIn={signedIn} empty={t.emptyDocs}/>}

      {section==='favorites'&&<>
        {favorites.length?<View>{favorites.map((item,i)=><ScalePressable key={item.id} onPress={()=>onFavorite(item.id)} accessibilityRole="button" accessibilityLabel={item.label}
            style={[styles.item,{flexDirection:row},i===favorites.length-1&&g.noBorder]}>
            <Icon name="star" size={18} color={colors.brand} filled/><View style={g.flex1}><Txt lang={lang} bold style={g.valueText}>{item.label}</Txt></View><Icon name={forward} size={16} color={colors.muted}/>
          </ScalePressable>)}</View>:<Txt lang={lang} style={g.body}>{t.emptyFavorites}</Txt>}
        <GlassButton lang={lang} icon="grid" label={t.browse} onPress={onBrowse}/>
      </>}

      {section==='notifications'&&<>
        {signedIn&&apiEnabled&&hasSession()&&<EmailPreference lang={lang}/>}
        {alertSync==='error'&&<><Note lang={lang} tone="danger">{t.failed}</Note><GlassButton lang={lang} label={accountDocCopy[lang].retry} onPress={()=>void onRefreshAlerts()}/></>}
        {alerts.length?<View>{alerts.map((a,i)=><ScalePressable key={a.id} onPress={()=>onAlert(a.requestId)} accessibilityRole="button" accessibilityLabel={`${a.title}. ${a.note}`}
            style={[styles.item,{flexDirection:row},i===alerts.length-1&&g.noBorder]}>
            <View style={styles.alertIcon}><Icon name="info" size={18} color="#76592A"/></View>
            <View style={g.flex1}><Txt lang={lang} bold style={g.valueText}>{a.title}</Txt><Txt lang={lang} style={g.meta}>{a.note}</Txt></View>
            <Icon name={forward} size={16} color={colors.muted}/>
          </ScalePressable>)}</View>:alertSync==='error'?null:<View accessibilityLiveRegion="polite"><Txt lang={lang} style={g.body}>{alertSync==='syncing'?t.working:t.emptyNotifications}</Txt></View>}
        <GlassButton lang={lang} icon="file" label={t.openRequests} onPress={onRequests}/>
      </>}

      {section==='security'&&<>
        <Txt lang={lang} style={g.body}>{signedIn?t.signedInNote:t.privacy}</Txt>
        <View style={styles.legal}>
          {([['terms',t.terms,'file'],['privacy',t.policy,'shield']] as const).map(([kind,label,icon],i)=><ScalePressable key={kind} accessibilityRole="button" accessibilityLabel={label} onPress={()=>onLegal(kind)}
            style={[styles.legalRow,{flexDirection:row},i===0&&styles.legalLine]}>
            <Icon name={icon} size={20} color={colors.brand}/><Txt lang={lang} bold style={{...g.valueText,...g.flex1}}>{label}</Txt><Icon name={forward} size={16} color={colors.muted}/>
          </ScalePressable>)}
        </View>
        {signedIn&&<>
          <WaLink lang={lang}/>
          <GlassButton lang={lang} icon="download" label={t.exportData} busy={working&&!confirmDelete} onPress={()=>{if(!working)void run(onExport,t.exported)}}/>
          <GlassButton lang={lang} icon="power" label={t.signOut} disabled={working} onPress={()=>{if(!working)void run(async()=>{await onSignOut()})}}/>
          {!confirmDelete
            ?<ScalePressable accessibilityRole="button" onPress={()=>setConfirmDelete(true)} style={[styles.danger,{flexDirection:row}]}>
              <Icon name="close" size={18} color={colors.danger}/><Txt lang={lang} bold style={styles.dangerText}>{t.deleteAccount}</Txt>
            </ScalePressable>
            :<View style={styles.confirm}>
              <Note lang={lang} tone="danger">{t.deleteWarn}</Note>
              <GlassField lang={lang} label={t.deletePassword} value={deletePw} onChangeText={setDeletePw} secureTextEntry autoCapitalize="none" autoCorrect={false}/>
              <Txt lang={lang} style={g.meta}>{t.deletePasswordHint}</Txt>
              <ScalePressable accessibilityRole="button" accessibilityState={{disabled:working,busy:working}} disabled={working} onPress={()=>{if(!working)void run(()=>onDelete(deletePw||undefined))}}
                rippleColor="rgba(255,255,255,0.3)" style={[styles.dangerFill,{flexDirection:row},working&&g.disabled]}>
                <Txt lang={lang} bold style={styles.dangerFillText}>{t.deleteConfirm}</Txt>
              </ScalePressable>
              <GlassButton lang={lang} label={t.cancel} onPress={()=>setConfirmDelete(false)}/>
            </View>}
          {!!privacyMsg&&<View accessibilityLiveRegion="polite"><Note lang={lang}>{privacyMsg}</Note></View>}
        </>}
      </>}

      {section==='language'&&<View accessibilityRole="radiogroup" style={styles.languages}>
        {LANGS.map(code=>{const on=lang===code;return <ScalePressable key={code} accessibilityRole="radio" accessibilityState={{checked:on}} aria-checked={on}
          accessibilityLabel={LANG_INFO[code].native} onPress={()=>onLanguage(code)} style={[styles.radio,{flexDirection:row},on&&styles.radioOn]}>
          <View style={[styles.radioDot,on&&styles.radioDotOn]}>{on&&<View style={styles.radioInner}/>}</View>
          <View style={g.flex1}><Txt lang={code} bold style={g.valueText}>{LANG_INFO[code].native}</Txt></View>
        </ScalePressable>})}
      </View>}
    </GlassCard>}
  </GlassScreen>;
}

const accountDocCopy={
  ar:{loading:'جارٍ تحميل المستندات…',error:'تعذّر تحميل المستندات.',retry:'إعادة المحاولة',open:'فتح المستند',openError:'تعذّر فتح المستند. أعد المحاولة.'},
  en:{loading:'Loading documents…',error:'Documents could not be loaded.',retry:'Try again',open:'Open document',openError:'Could not open the document. Try again.'},
  ru:{loading:'Загрузка документов…',error:'Не удалось загрузить документы.',retry:'Повторить',open:'Открыть документ',openError:'Не удалось открыть документ. Повторите попытку.'},
  zh:{loading:'正在加载文件…',error:'无法加载文件。',retry:'重试',open:'打开文件',openError:'无法打开文件，请重试。'},
  fr:{loading:'Chargement des documents…',error:'Impossible de charger les documents.',retry:'Réessayer',open:'Ouvrir le document',openError:'Impossible d’ouvrir le document. Réessayez.'},
  ur:{loading:'دستاویزات لوڈ ہو رہی ہیں…',error:'دستاویزات لوڈ نہیں ہو سکیں۔',retry:'دوبارہ کوشش کریں',open:'دستاویز کھولیں',openError:'دستاویز نہیں کھل سکی۔ دوبارہ کوشش کریں۔'},
};

const vaultCopy:Record<Language,{add:string;hint:string;signIn:string;remove:string;confirm:string;failed:string}>={
  ar:{add:'رفع مستند',hint:'PDF أو JPG أو PNG • حتى ٥ ميغابايت. يُحفظ مشفّراً في حسابك.',signIn:'سجّل الدخول لحفظ مستنداتك في حسابك.',remove:'حذف',confirm:'اضغط مرة ثانية للحذف',failed:'تعذر تنفيذ العملية. حاول مرة أخرى.'},
  en:{add:'Upload a document',hint:'PDF, JPG or PNG • up to 5 MB. Stored encrypted in your account.',signIn:'Sign in to keep documents in your account.',remove:'Delete',confirm:'Tap again to delete',failed:'That did not work. Try again.'},
  ru:{add:'Загрузить документ',hint:'PDF, JPG или PNG • до 5 МБ. Хранится в зашифрованном виде.',signIn:'Войдите, чтобы сохранять документы.',remove:'Удалить',confirm:'Нажмите ещё раз для удаления',failed:'Не получилось. Повторите попытку.'},
  zh:{add:'上传文件',hint:'PDF、JPG 或 PNG • 最大 5 MB。加密保存在您的账户中。',signIn:'登录后即可保存文件。',remove:'删除',confirm:'再次点按以删除',failed:'操作失败，请重试。'},
  fr:{add:'Ajouter un document',hint:'PDF, JPG ou PNG • 5 Mo maximum. Conservé chiffré dans votre compte.',signIn:'Connectez-vous pour conserver vos documents.',remove:'Supprimer',confirm:'Touchez à nouveau pour supprimer',failed:'Échec. Réessayez.'},
  ur:{add:'دستاویز اپ لوڈ کریں',hint:'PDF، JPG یا PNG • 5 MB تک۔ اکاؤنٹ میں خفیہ محفوظ۔',signIn:'دستاویزات محفوظ کرنے کے لیے سائن ان کریں۔',remove:'حذف کریں',confirm:'حذف کے لیے دوبارہ دبائیں',failed:'ناکام۔ دوبارہ کوشش کریں۔'},
};

function AccountDocuments({lang,local,signedIn,empty}:{lang:Language;local:Props['documents'];signedIn:boolean;empty:string}){
  const t=accountDocCopy[lang],online=apiEnabled&&signedIn,row=rowFor(lang),forward:IconName=isRTL(lang)?'back':'next';
  const [files,setFiles]=useState<ClientFile[]>([]);
  const [progress,setProgress]=useState<'loading'|'ready'|'error'>(online?'loading':'ready');
  const [attempt,setAttempt]=useState(0);
  const [opening,setOpening]=useState<string|null>(null);
  const [openError,setOpenError]=useState(false);
  const v=vaultCopy[lang];
  const [vault,setVault]=useState<ClientFile[]>([]);
  const [busy,setBusy]=useState(false),[vaultError,setVaultError]=useState(false),[armed,setArmed]=useState<string|null>(null);
  const run=async(job:()=>Promise<void>)=>{if(busy)return;setBusy(true);setVaultError(false);
    try{await job();setVault(await listVault(new AbortController().signal))}catch{setVaultError(true)}finally{setBusy(false)}};
  const add=()=>void run(async()=>{const f=await attachClientDocument({ar:'مستند محفوظ',en:'Saved document'},lang);if(f)await uploadVault(f,await getBytes(f))});
  const remove=(id:string)=>{if(armed!==id){setArmed(id);return}setArmed(null);void run(()=>deleteRemoteFile(id))};
  useEffect(()=>{
    if(!online){setFiles([]);setProgress('ready');return}
    const controller=new AbortController();
    setProgress('loading');
    void listVault(controller.signal).then(value=>{if(!controller.signal.aborted)setVault(value)}).catch(()=>{if(!controller.signal.aborted)setVaultError(true)});
    void listAccountDocuments(controller.signal).then(value=>{
      if(!controller.signal.aborted){setFiles(value);setProgress('ready')}
    }).catch(()=>{if(!controller.signal.aborted)setProgress('error')});
    return ()=>controller.abort();
  },[online,attempt]);
  const openFile=async(file:ClientFile)=>{
    if(opening)return;
    setOpening(file.id);setOpenError(false);
    try{await previewFile(file)}catch{setOpenError(true)}finally{setOpening(null)}
  };
  const names=(name:string)=><><Icon name="file" size={18} color={colors.brand}/><View style={g.flex1}><Txt lang="en" style={g.valueText} numberOfLines={2}>{name}</Txt></View></>;
  return <>
    {online?<><GlassButton lang={lang} primary icon="upload" busy={busy} label={v.add} onPress={add}/><Txt lang={lang} style={g.meta}>{v.hint}</Txt></>:<Note lang={lang}>{v.signIn}</Note>}
    {vaultError&&<View accessibilityLiveRegion="polite"><Note lang={lang} tone="danger">{v.failed}</Note></View>}
    {online&&vault.map(file=><View key={file.id} style={[styles.item,{flexDirection:row}]}>
      <ScalePressable accessibilityRole="button" accessibilityLabel={`${t.open}: ${file.name}`} disabled={!!opening} onPress={()=>void openFile(file)} style={[g.flex1,styles.item,{flexDirection:row,borderBottomWidth:0}]}>{names(file.name)}</ScalePressable>
      <GlassButton lang={lang} compact label={armed===file.id?v.confirm:v.remove} accessibilityLabel={`${v.remove}: ${file.name}`} disabled={busy} onPress={()=>remove(file.id)}/>
    </View>)}
    {online&&files.map(file=><ScalePressable key={file.id} accessibilityRole="button" accessibilityLabel={`${t.open}: ${file.name}`}
      accessibilityState={{busy:opening===file.id,disabled:!!opening}} disabled={!!opening} onPress={()=>void openFile(file)} style={[styles.item,{flexDirection:row}]}>
      {names(file.name)}{opening===file.id?<ActivityIndicator color={colors.brand}/>:<Icon name={forward} size={16} color={colors.muted}/>}
    </ScalePressable>)}
    {local.map(item=><View key={item.key} style={[styles.item,{flexDirection:row}]}>{names(item.name)}</View>)}
    {progress==='loading'&&<View accessibilityLiveRegion="polite"><Note lang={lang}>{t.loading}</Note></View>}
    {progress==='error'&&<><Note lang={lang} tone="danger">{t.error}</Note><GlassButton lang={lang} label={t.retry} onPress={()=>setAttempt(a=>a+1)}/></>}
    {openError&&<View accessibilityLiveRegion="polite"><Note lang={lang} tone="danger">{t.openError}</Note></View>}
    {progress==='ready'&&!files.length&&!local.length&&!vault.length&&<Txt lang={lang} style={g.body}>{empty}</Txt>}
  </>;
}

const mailCopy:Record<Language,[string,string,string]>={
  ar:['إيميلات متابعة الطلب','الفواتير والرموز والمستندات المطلوبة بتوصلك دائماً.','تعذر حفظ الاختيار.'],
  en:['Request progress emails','Invoices, codes and required documents are always sent.','Could not save your choice.'],
  ru:['Письма о ходе заявки','Счета, коды и нужные документы приходят всегда.','Не удалось сохранить.'],
  zh:['申请进度邮件','发票、验证码和所需文件通知始终发送。','无法保存设置。'],
  fr:['E-mails de suivi','Les factures, codes et documents requis sont toujours envoyés.','Impossible d’enregistrer.'],
  ur:['درخواست کی پیش رفت کی ای میلز','انوائس، کوڈ اور مطلوبہ دستاویزات ہمیشہ بھیجی جاتی ہیں۔','انتخاب محفوظ نہیں ہو سکا۔'],
};
function EmailPreference({lang}:{lang:Language}){
  const [on,setOn]=useState<boolean|null>(null),[failed,setFailed]=useState(false);
  const [label,hint,error]=mailCopy[lang];
  useEffect(()=>{let live=true;void me().then(r=>{if(live&&r.user.status_emails!==undefined)setOn(r.user.status_emails!==0)}).catch(()=>{});return()=>{live=false}},[]);
  if(on===null)return null; // unknown (offline or older server): show no switch rather than a wrong one
  const change=(v:boolean)=>{setOn(v);setFailed(false);void setStatusEmails(v).catch(()=>{setOn(!v);setFailed(true)})};
  return <View style={styles.legal}>
    <View style={[styles.legalRow,{flexDirection:rowFor(lang)}]}>
      <View style={g.flex1}><Txt lang={lang} bold style={g.valueText}>{label}</Txt><Txt lang={lang} style={g.meta}>{hint}</Txt></View>
      <Switch accessibilityLabel={label} value={on} onValueChange={change} trackColor={{true:colors.brand}}/>
    </View>
    {failed&&<Note lang={lang} tone="danger">{error}</Note>}
  </View>;
}
const styles=StyleSheet.create({
  legal:{borderWidth:1,borderColor:'rgba(33,56,140,0.22)',borderRadius:18,borderCurve:'continuous',backgroundColor:'#FFFFFF',paddingHorizontal:space.md},
  legalRow:{alignItems:'center',gap:space.md,minHeight:56,paddingVertical:space.sm},
  legalLine:{borderBottomWidth:1,borderColor:'rgba(33,56,140,0.14)'},
  logo:{width:44,height:44,borderRadius:22,borderCurve:'continuous',borderWidth:1.5,borderColor:'#D9BC7E'},
  identity:{alignItems:'center',gap:space.md},
  identityText:{gap:2},
  name:{fontSize:type.title2,lineHeight:30},
  pill:{alignItems:'center',gap:4,paddingVertical:3,paddingHorizontal:space.sm,borderRadius:radius.pill,borderCurve:'continuous',backgroundColor:colors.brandTint,marginTop:space.xs},
  pillText:{fontSize:type.caption,lineHeight:16,color:colors.brand},
  avatarButton:{width:80,height:80},
  avatar:{width:76,height:76,borderRadius:38,borderCurve:'continuous',overflow:'hidden',borderWidth:1.5,borderColor:'#D9BC7E',alignItems:'center',justifyContent:'center',backgroundColor:'#E8EDFB'},
  photo:{width:'100%',height:'100%'},
  camera:{position:'absolute',bottom:0,right:0,width:30,height:30,borderRadius:15,borderCurve:'continuous',backgroundColor:colors.orange,borderWidth:2,borderColor:colors.white,alignItems:'center',justifyContent:'center'},
  shortcuts:{gap:space.sm},
  shortcut:{flex:1,minHeight:88,alignItems:'center',justifyContent:'center',gap:2,paddingHorizontal:space.xs,borderRadius:radius.card,borderCurve:'continuous',
    backgroundColor:'rgba(255,255,255,0.85)',borderWidth:1,borderColor:'rgba(255,255,255,0.9)',overflow:'hidden'},
  shortcutAlert:{backgroundColor:'#F6EDD6',borderColor:'#D9BC7E'},
  count:{fontSize:type.title2,lineHeight:28},
  shortcutName:{fontSize:type.caption,lineHeight:16,textAlign:'center',color:colors.muted},
  menuItem:{alignItems:'center',gap:space.md,minHeight:layout.minTouch+16,paddingVertical:space.sm,borderBottomWidth:layout.hairline,borderBottomColor:colors.line},
  menuIcon:{width:36,height:36,borderRadius:radius.control-2,borderCurve:'continuous',backgroundColor:colors.brandTint,alignItems:'center',justifyContent:'center'},
  label:{fontSize:type.subhead,lineHeight:22},
  badgeCount:{minWidth:24,height:24,borderRadius:12,borderCurve:'continuous',paddingHorizontal:6,alignItems:'center',justifyContent:'center',backgroundColor:colors.orange},
  badgeCountText:{fontSize:type.caption,lineHeight:16,color:'#FFFFFF'},
  exit:{minHeight:52,alignItems:'center',justifyContent:'center',gap:space.sm,borderRadius:16,borderCurve:'continuous',borderWidth:1,borderColor:'#E3B9AF',backgroundColor:'rgba(255,244,240,0.9)',overflow:'hidden'},
  exitText:{fontSize:type.subhead,color:colors.danger},
  item:{alignItems:'center',gap:space.md,minHeight:layout.minTouch+8,paddingVertical:space.sm,borderBottomWidth:layout.hairline,borderBottomColor:colors.line},
  alertIcon:{width:34,height:34,borderRadius:17,borderCurve:'continuous',alignItems:'center',justifyContent:'center',backgroundColor:'#F6EDD6'},
  pair:{gap:space.sm},
  danger:{minHeight:52,alignItems:'center',justifyContent:'center',gap:space.sm,borderRadius:16,borderCurve:'continuous',borderWidth:1,borderColor:'#E3B9AF',backgroundColor:'rgba(255,244,240,0.9)',overflow:'hidden'},
  dangerText:{fontSize:type.subhead,color:colors.danger},
  confirm:{gap:space.sm},
  dangerFill:{minHeight:52,alignItems:'center',justifyContent:'center',borderRadius:16,borderCurve:'continuous',backgroundColor:colors.danger,overflow:'hidden'},
  dangerFillText:{fontSize:type.subhead,color:'#FFFFFF'},
  languages:{gap:space.sm},
  radio:{alignItems:'center',gap:space.md,minHeight:layout.minTouch+8,paddingHorizontal:space.md,borderRadius:radius.control,borderCurve:'continuous',borderWidth:1,borderColor:colors.line,backgroundColor:'rgba(255,255,255,0.7)',overflow:'hidden'},
  radioOn:{borderColor:colors.orange,backgroundColor:'#E8EDFB'},
  radioDot:{width:22,height:22,borderRadius:11,borderCurve:'continuous',borderWidth:2,borderColor:colors.muted,alignItems:'center',justifyContent:'center'},
  radioDotOn:{borderColor:colors.orange},
  radioInner:{width:10,height:10,borderRadius:5,borderCurve:'continuous',backgroundColor:colors.orange},
});
