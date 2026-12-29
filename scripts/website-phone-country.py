#!/usr/bin/env python3
"""Inject an international phone country picker into the Framer phone fields of
website/company-formation-dubai.html and website/ar/company-formation-dubai.html.
Idempotent; run from anywhere (paths resolve from this script). Pattern follows
website-free-zones.py.

Owner, 29 Dec 2026: visitors from outside the UAE choose their country first,
then type their number. Each <input type="tel" name="Phone"> gets a <select>
(flag beside dialling code only, no long country name and no AE code, UAE +971 by default, same country list as
mobile/src/auth/countries.ts) immediately before it, inside the existing Framer
input wrapper, so the page design and field height do not change. The select
has no name attribute, so the submitted form data is unchanged apart from the
Phone value itself, which is rewritten on change/submit as +<dial><local>
with no leading zero. Basic validation: UAE mobile 5xxxxxxxx; other countries
4-14 local digits and at most 15 digits in total; the error message follows
the page language (Arabic RTL / English LTR).

The inline script also re-inserts a picker if Framer hydration/re-render
removes the statically injected one, and normalises in the capture phase of
submit so Framer reads the international value."""
import html, pathlib, re

# [ISO 3166 code, dialling code without "+", English name, Arabic name]
# Same list and order as mobile/src/auth/countries.ts: every country in the world (UAE first).
COUNTRIES = [
 ('AE', '971', 'United Arab Emirates', 'الإمارات'),('SA', '966', 'Saudi Arabia', 'السعودية'),('KW', '965', 'Kuwait', 'الكويت'),('QA', '974', 'Qatar', 'قطر'),
 ('BH', '973', 'Bahrain', 'البحرين'),('OM', '968', 'Oman', 'عُمان'),('EG', '20', 'Egypt', 'مصر'),('JO', '962', 'Jordan', 'الأردن'),
 ('LB', '961', 'Lebanon', 'لبنان'),('SY', '963', 'Syria', 'سوريا'),('IQ', '964', 'Iraq', 'العراق'),('PS', '970', 'Palestine', 'فلسطين'),
 ('YE', '967', 'Yemen', 'اليمن'),('SD', '249', 'Sudan', 'السودان'),('LY', '218', 'Libya', 'ليبيا'),('TN', '216', 'Tunisia', 'تونس'),
 ('DZ', '213', 'Algeria', 'الجزائر'),('MA', '212', 'Morocco', 'المغرب'),('MR', '222', 'Mauritania', 'موريتانيا'),('SO', '252', 'Somalia', 'الصومال'),
 ('DJ', '253', 'Djibouti', 'جيبوتي'),('KM', '269', 'Comoros', 'جزر القمر'),('IN', '91', 'India', 'الهند'),('PK', '92', 'Pakistan', 'باكستان'),
 ('BD', '880', 'Bangladesh', 'بنغلاديش'),('LK', '94', 'Sri Lanka', 'سريلانكا'),('NP', '977', 'Nepal', 'نيبال'),('AF', '93', 'Afghanistan', 'أفغانستان'),
 ('PH', '63', 'Philippines', 'الفلبين'),('CN', '86', 'China', 'الصين'),('HK', '852', 'Hong Kong', 'هونغ كونغ'),('JP', '81', 'Japan', 'اليابان'),
 ('KR', '82', 'South Korea', 'كوريا الجنوبية'),('SG', '65', 'Singapore', 'سنغافورة'),('MY', '60', 'Malaysia', 'ماليزيا'),('ID', '62', 'Indonesia', 'إندونيسيا'),
 ('TH', '66', 'Thailand', 'تايلاند'),('VN', '84', 'Vietnam', 'فيتنام'),('RU', '7', 'Russia', 'روسيا'),('KZ', '7', 'Kazakhstan', 'كازاخستان'),
 ('UZ', '998', 'Uzbekistan', 'أوزبكستان'),('UA', '380', 'Ukraine', 'أوكرانيا'),('AZ', '994', 'Azerbaijan', 'أذربيجان'),('GE', '995', 'Georgia', 'جورجيا'),
 ('AM', '374', 'Armenia', 'أرمينيا'),('BY', '375', 'Belarus', 'بيلاروسيا'),('KG', '996', 'Kyrgyzstan', 'قيرغيزستان'),('TJ', '992', 'Tajikistan', 'طاجيكستان'),
 ('TM', '993', 'Turkmenistan', 'تركمانستان'),('TR', '90', 'Türkiye', 'تركيا'),('IR', '98', 'Iran', 'إيران'),('CY', '357', 'Cyprus', 'قبرص'),
 ('GB', '44', 'United Kingdom', 'المملكة المتحدة'),('FR', '33', 'France', 'فرنسا'),('DE', '49', 'Germany', 'ألمانيا'),('IT', '39', 'Italy', 'إيطاليا'),
 ('ES', '34', 'Spain', 'إسبانيا'),('NL', '31', 'Netherlands', 'هولندا'),('BE', '32', 'Belgium', 'بلجيكا'),('CH', '41', 'Switzerland', 'سويسرا'),
 ('AT', '43', 'Austria', 'النمسا'),('IE', '353', 'Ireland', 'أيرلندا'),('PT', '351', 'Portugal', 'البرتغال'),('GR', '30', 'Greece', 'اليونان'),
 ('SE', '46', 'Sweden', 'السويد'),('NO', '47', 'Norway', 'النرويج'),('DK', '45', 'Denmark', 'الدنمارك'),('FI', '358', 'Finland', 'فنلندا'),
 ('PL', '48', 'Poland', 'بولندا'),('CZ', '420', 'Czechia', 'التشيك'),('HU', '36', 'Hungary', 'المجر'),('RO', '40', 'Romania', 'رومانيا'),
 ('BG', '359', 'Bulgaria', 'بلغاريا'),('RS', '381', 'Serbia', 'صربيا'),('US', '1', 'United States', 'الولايات المتحدة'),('CA', '1', 'Canada', 'كندا'),
 ('MX', '52', 'Mexico', 'المكسيك'),('BR', '55', 'Brazil', 'البرازيل'),('AR', '54', 'Argentina', 'الأرجنتين'),('CO', '57', 'Colombia', 'كولومبيا'),
 ('CL', '56', 'Chile', 'تشيلي'),('PE', '51', 'Peru', 'بيرو'),('NG', '234', 'Nigeria', 'نيجيريا'),('KE', '254', 'Kenya', 'كينيا'),
 ('ET', '251', 'Ethiopia', 'إثيوبيا'),('ER', '291', 'Eritrea', 'إريتريا'),('UG', '256', 'Uganda', 'أوغندا'),('TZ', '255', 'Tanzania', 'تنزانيا'),
 ('GH', '233', 'Ghana', 'غانا'),('ZA', '27', 'South Africa', 'جنوب أفريقيا'),('SN', '221', 'Senegal', 'السنغال'),('CM', '237', 'Cameroon', 'الكاميرون'),
 ('AU', '61', 'Australia', 'أستراليا'),('NZ', '64', 'New Zealand', 'نيوزيلندا'),('AX', '35818', 'Åland Islands', 'جزر آلاند'),('AL', '355', 'Albania', 'ألبانيا'),
 ('AS', '1684', 'American Samoa', 'ساموا الأمريكية'),('AD', '376', 'Andorra', 'أندورا'),('AO', '244', 'Angola', 'أنغولا'),('AI', '1264', 'Anguilla', 'أنغويلا'),
 ('AG', '1268', 'Antigua and Barbuda', 'أنتيغوا وبربودا'),('AW', '297', 'Aruba', 'أروبا'),('BS', '1242', 'Bahamas', 'جزر البهاما'),('BB', '1246', 'Barbados', 'بربادوس'),
 ('BZ', '501', 'Belize', 'بليز'),('BJ', '229', 'Benin', 'بنين'),('BM', '1441', 'Bermuda', 'برمودا'),('BT', '975', 'Bhutan', 'بوتان'),
 ('BO', '591', 'Bolivia', 'بوليفيا'),('BA', '387', 'Bosnia and Herzegovina', 'البوسنة والهرسك'),('BW', '267', 'Botswana', 'بوتسوانا'),('BV', '47', 'Bouvet Island', 'جزيرة بوفيه'),
 ('IO', '246', 'British Indian Ocean Territory', 'الإقليم البريطاني في المحيط الهندي'),('VG', '1284', 'British Virgin Islands', 'جزر فيرجن البريطانية'),('BN', '673', 'Brunei', 'بروناي'),('BF', '226', 'Burkina Faso', 'بوركينا فاسو'),
 ('BI', '257', 'Burundi', 'بوروندي'),('KH', '855', 'Cambodia', 'كمبوديا'),('CV', '238', 'Cape Verde', 'الرأس الأخضر'),('BQ', '599', 'Caribbean Netherlands', 'هولندا الكاريبية'),
 ('KY', '1345', 'Cayman Islands', 'جزر كايمان'),('CF', '236', 'Central African Republic', 'جمهورية أفريقيا الوسطى'),('TD', '235', 'Chad', 'تشاد'),('CX', '61', 'Christmas Island', 'جزيرة كريسماس'),
 ('CC', '61', 'Cocos (Keeling) Islands', 'جزر كوكوس (كيلينغ)'),('CG', '242', 'Congo', 'الكونغو - برازافيل'),('CK', '682', 'Cook Islands', 'جزر كوك'),('CR', '506', 'Costa Rica', 'كوستاريكا'),
 ('HR', '385', 'Croatia', 'كرواتيا'),('CU', '53', 'Cuba', 'كوبا'),('CW', '599', 'Curaçao', 'كوراساو'),('DM', '1767', 'Dominica', 'دومينيكا'),
 ('DO', '1809', 'Dominican Republic', 'جمهورية الدومينيكان'),('CD', '243', 'DR Congo', 'الكونغو - كينشاسا'),('EC', '593', 'Ecuador', 'الإكوادور'),('SV', '503', 'El Salvador', 'السلفادور'),
 ('GQ', '240', 'Equatorial Guinea', 'غينيا الاستوائية'),('EE', '372', 'Estonia', 'إستونيا'),('SZ', '268', 'Eswatini', 'إسواتيني'),('FK', '500', 'Falkland Islands', 'جزر فوكلاند'),
 ('FO', '298', 'Faroe Islands', 'جزر فارو'),('FJ', '679', 'Fiji', 'فيجي'),('GF', '594', 'French Guiana', 'غويانا الفرنسية'),('PF', '689', 'French Polynesia', 'بولينيزيا الفرنسية'),
 ('TF', '262', 'French Southern and Antarctic Lands', 'الأقاليم الجنوبية الفرنسية'),('GA', '241', 'Gabon', 'الغابون'),('GM', '220', 'Gambia', 'غامبيا'),('GI', '350', 'Gibraltar', 'جبل طارق'),
 ('GL', '299', 'Greenland', 'غرينلاند'),('GD', '1473', 'Grenada', 'غرينادا'),('GP', '590', 'Guadeloupe', 'غوادلوب'),('GU', '1671', 'Guam', 'غوام'),
 ('GT', '502', 'Guatemala', 'غواتيمالا'),('GG', '44', 'Guernsey', 'غيرنزي'),('GN', '224', 'Guinea', 'غينيا'),('GW', '245', 'Guinea-Bissau', 'غينيا بيساو'),
 ('GY', '592', 'Guyana', 'غيانا'),('HT', '509', 'Haiti', 'هايتي'),('HN', '504', 'Honduras', 'هندوراس'),('IS', '354', 'Iceland', 'آيسلندا'),
 ('IM', '44', 'Isle of Man', 'جزيرة مان'),('IL', '972', 'Israel', 'إسرائيل'),('CI', '225', 'Ivory Coast', 'ساحل العاج'),('JM', '1658', 'Jamaica', 'جامايكا'),
 ('JE', '44', 'Jersey', 'جيرسي'),('KI', '686', 'Kiribati', 'كيريباتي'),('XK', '383', 'Kosovo', 'كوسوفو'),('LA', '856', 'Laos', 'لاوس'),
 ('LV', '371', 'Latvia', 'لاتفيا'),('LS', '266', 'Lesotho', 'ليسوتو'),('LR', '231', 'Liberia', 'ليبيريا'),('LI', '423', 'Liechtenstein', 'ليختنشتاين'),
 ('LT', '370', 'Lithuania', 'ليتوانيا'),('LU', '352', 'Luxembourg', 'لوكسمبورغ'),('MO', '853', 'Macau', 'منطقة ماكاو الإدارية الخاصة'),('MG', '261', 'Madagascar', 'مدغشقر'),
 ('MW', '265', 'Malawi', 'ملاوي'),('MV', '960', 'Maldives', 'جزر المالديف'),('ML', '223', 'Mali', 'مالي'),('MT', '356', 'Malta', 'مالطا'),
 ('MH', '692', 'Marshall Islands', 'جزر مارشال'),('MQ', '596', 'Martinique', 'جزر المارتينيك'),('MU', '230', 'Mauritius', 'موريشيوس'),('YT', '262', 'Mayotte', 'مايوت'),
 ('FM', '691', 'Micronesia', 'ميكرونيزيا'),('MD', '373', 'Moldova', 'مولدوفا'),('MC', '377', 'Monaco', 'موناكو'),('MN', '976', 'Mongolia', 'منغوليا'),
 ('ME', '382', 'Montenegro', 'الجبل الأسود'),('MS', '1664', 'Montserrat', 'مونتسرات'),('MZ', '258', 'Mozambique', 'موزمبيق'),('MM', '95', 'Myanmar', 'ميانمار (بورما)'),
 ('NA', '264', 'Namibia', 'ناميبيا'),('NR', '674', 'Nauru', 'ناورو'),('NC', '687', 'New Caledonia', 'كاليدونيا الجديدة'),('NI', '505', 'Nicaragua', 'نيكاراغوا'),
 ('NE', '227', 'Niger', 'النيجر'),('NU', '683', 'Niue', 'نيوي'),('NF', '672', 'Norfolk Island', 'جزيرة نورفولك'),('KP', '850', 'North Korea', 'كوريا الشمالية'),
 ('MK', '389', 'North Macedonia', 'مقدونيا الشمالية'),('MP', '1670', 'Northern Mariana Islands', 'جزر ماريانا الشمالية'),('PW', '680', 'Palau', 'بالاو'),('PA', '507', 'Panama', 'بنما'),
 ('PG', '675', 'Papua New Guinea', 'بابوا غينيا الجديدة'),('PY', '595', 'Paraguay', 'باراغواي'),('PN', '64', 'Pitcairn Islands', 'جزر بيتكيرن'),('PR', '1787', 'Puerto Rico', 'بورتوريكو'),
 ('RE', '262', 'Réunion', 'روينيون'),('RW', '250', 'Rwanda', 'رواندا'),('BL', '590', 'Saint Barthélemy', 'سان بارتليمي'),('SH', '290', 'Saint Helena, Ascension and Tristan da Cunha', 'سانت هيلينا'),
 ('KN', '1869', 'Saint Kitts and Nevis', 'سانت كيتس ونيفيس'),('LC', '1758', 'Saint Lucia', 'سانت لوسيا'),('MF', '590', 'Saint Martin', 'سان مارتن'),('PM', '508', 'Saint Pierre and Miquelon', 'سان بيير ومكويلون'),
 ('VC', '1784', 'Saint Vincent and the Grenadines', 'سانت فنسنت وجزر غرينادين'),('WS', '685', 'Samoa', 'ساموا'),('SM', '378', 'San Marino', 'سان مارينو'),('ST', '239', 'São Tomé and Príncipe', 'ساو تومي وبرينسيبي'),
 ('SC', '248', 'Seychelles', 'سيشل'),('SL', '232', 'Sierra Leone', 'سيراليون'),('SX', '1721', 'Sint Maarten', 'سانت مارتن'),('SK', '421', 'Slovakia', 'سلوفاكيا'),
 ('SI', '386', 'Slovenia', 'سلوفينيا'),('SB', '677', 'Solomon Islands', 'جزر سليمان'),('GS', '500', 'South Georgia', 'جورجيا الجنوبية وجزر ساندويتش الجنوبية'),('SS', '211', 'South Sudan', 'جنوب السودان'),
 ('SR', '597', 'Suriname', 'سورينام'),('SJ', '4779', 'Svalbard and Jan Mayen', 'سفالبارد وجان ماين'),('TW', '886', 'Taiwan', 'تايوان'),('TL', '670', 'Timor-Leste', 'تيمور - ليشتي'),
 ('TG', '228', 'Togo', 'توغو'),('TK', '690', 'Tokelau', 'توكيلاو'),('TO', '676', 'Tonga', 'تونغا'),('TT', '1868', 'Trinidad and Tobago', 'ترينيداد وتوباغو'),
 ('TC', '1649', 'Turks and Caicos Islands', 'جزر توركس وكايكوس'),('TV', '688', 'Tuvalu', 'توفالو'),('UM', '1808', 'United States Minor Outlying Islands', 'جزر الولايات المتحدة النائية'),('VI', '1340', 'United States Virgin Islands', 'جزر فيرجن الأمريكية'),
 ('UY', '598', 'Uruguay', 'أورغواي'),('VU', '678', 'Vanuatu', 'فانواتو'),('VA', '3906698', 'Vatican City', 'الفاتيكان'),('VE', '58', 'Venezuela', 'فنزويلا'),
 ('WF', '681', 'Wallis and Futuna', 'جزر والس وفوتونا'),('EH', '2125288', 'Western Sahara', 'الصحراء الغربية'),('ZM', '260', 'Zambia', 'زامبيا'),('ZW', '263', 'Zimbabwe', 'زيمبابوي'),
]

CSS = ('<style id="tf-phone-css">'
 # Owner rule: the whole phone row is English-direction, one connected place, even on the Arabic
 # page: country picker and number in one LTR line, Latin digit font, no divider, no split.
 '.tf-phone-wrap{direction:ltr!important}'
 '.tf-phone-country{flex:0 0 92px;min-width:0;max-width:92px;height:100%;margin:0;'
 'padding:0 4px 0 0;border:0;background:transparent;direction:ltr;text-align:left;'
 'color:var(--framer-input-font-color,#fff);color-scheme:dark;'
 'font-family:Manrope,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;font-size:16px;text-overflow:ellipsis;cursor:pointer}'
 '.tf-phone-wrap input[type="tel"]{direction:ltr!important;text-align:left!important;'
 'font-family:Manrope,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif!important}'
 '.tf-phone-country option{color:#111;background:#fff}'
 '.tf-phone-country:focus-visible{outline:2px solid #ff991c;outline-offset:-2px}'
 '.tf-phone-error{display:block;margin-top:6px;color:#ff8a70;font-size:.85rem;line-height:1.4}'
 '.tf-phone-error[hidden]{display:none}'
 '.tf-phone-invalid{box-shadow:inset 0 0 0 1px #ff8a70!important}'
 '</style>')

JS = r'''<script id="tf-phone-js">
(function(){
'use strict';
var AR=typeof document!=='undefined'&&/^ar/i.test(document.documentElement.lang||'');
var MSG=AR?{empty:'أدخل رقم هاتفك.',ae:'أدخل رقم جوال إماراتي صحيح، مثال: 50 123 4567.',bad:'أدخل رقم هاتف صحيحًا للدولة المختارة.',country:'الدولة'}
          :{empty:'Enter your phone number.',ae:'Enter a valid UAE mobile number, e.g. 50 123 4567.',bad:'Enter a valid phone number for the selected country.',country:'Country'};
function digits(s){return String(s==null?'':s)
  .replace(/[٠-٩]/g,function(c){return '٠١٢٣٤٥٦٧٨٩'.indexOf(c);})
  .replace(/[۰-۹]/g,function(c){return '۰۱۲۳۴۵۶۷۸۹'.indexOf(c);});}
/* known: [[iso,dial],...]. Returns {ok,value,iso,dial,local} or {ok:false,empty?}. */
function parsePhone(raw,iso,dial,known){
  var t=digits(raw).trim(); if(!t)return{ok:false,empty:true};
  var flat=t.replace(/[\s().\-]/g,'');
  var intl=flat.charAt(0)==='+'||flat.indexOf('00')===0;
  var d=t.replace(/\D/g,''); if(!d)return{ok:false};
  var isoOut=iso,dialOut=dial,local;
  if(intl){
    if(flat.indexOf('00')===0)d=d.slice(2);
    var matched=null;
    if(d.indexOf(dial)===0&&d.length-dial.length>=4)matched=[iso,dial];
    else{var sorted=(known||[]).slice().sort(function(a,b){return b[1].length-a[1].length;});
      for(var i=0;i<sorted.length;i++){if(d.indexOf(sorted[i][1])===0&&d.length-sorted[i][1].length>=4){matched=sorted[i];break;}}}
    if(!matched){ /* dialling code outside the list: keep a plausible full international number as typed */
      return(d.length>=7&&d.length<=15)?{ok:true,value:'+'+d,iso:iso,dial:dial,local:d,unknown:true}:{ok:false};}
    isoOut=matched[0];dialOut=matched[1];local=d.slice(dialOut.length).replace(/^0+/,'');
  }else{
    local=d.replace(/^0+/,'');
    if(iso==='AE'&&/^9715\d{8}$/.test(d))local=d.slice(3); /* bare 9715xxxxxxxx */
  }
  var ok=isoOut==='AE'?/^5\d{8}$/.test(local)
                      :(local.length>=4&&local.length<=14&&dialOut.length+local.length<=15);
  return ok?{ok:true,value:'+'+dialOut+local,iso:isoOut,dial:dialOut,local:local}
           :{ok:false,iso:isoOut,dial:dialOut,local:local};
}
function localOf(raw,iso,dial,known){var p=parsePhone(raw,iso,dial,known);
  if(p.local&&!p.unknown)return p.local;
  var d=digits(raw).replace(/\D/g,'');return d.replace(/^0+/,'');}
if(typeof module!=='undefined'&&module.exports){module.exports={parsePhone:parsePhone,localOf:localOf};return;}

var first=document.querySelector('select.tf-phone-country');
var templateOptions=first?first.innerHTML:'';
function selOf(input){var w=input.parentElement;return w?w.querySelector(':scope > select.tf-phone-country'):null;}
function knownOf(sel){var out=[],seen={};if(!sel)return out;
  for(var i=0;i<sel.options.length;i++){var p=sel.options[i].value.split(':');
    if(p.length===2&&!seen[p[0]]){seen[p[0]]=1;out.push([p[0],p[1]]);}}return out;}
function current(sel){var p=(sel?sel.value:'AE:971').split(':');return{iso:p[0],dial:p[1]||'971'};}
function errOf(input,create){var w=input.parentElement;if(!w||!w.parentElement)return null;
  var e=w.nextElementSibling;
  if(e&&e.classList&&e.classList.contains('tf-phone-error'))return e;
  if(!create)return null;
  e=document.createElement('span');e.className='tf-phone-error';e.setAttribute('role','alert');e.hidden=true;
  w.insertAdjacentElement('afterend',e);return e;}
function showError(input,msg){var e=errOf(input,true);if(e){e.textContent=msg;e.hidden=false;}
  input.setCustomValidity(msg);input.setAttribute('aria-invalid','true');
  if(input.parentElement)input.parentElement.classList.add('tf-phone-invalid');}
function clearError(input){var e=errOf(input,false);if(e){e.textContent='';e.hidden=true;}
  input.setCustomValidity('');input.removeAttribute('aria-invalid');
  if(input.parentElement)input.parentElement.classList.remove('tf-phone-invalid');}
function setValue(input,v){if(input.value===v)return;
  var desc=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value');
  if(desc&&desc.set)desc.set.call(input,v);else input.value=v;
  input.dispatchEvent(new Event('input',{bubbles:true}));
  input.dispatchEvent(new Event('change',{bubbles:true}));}
function syncSelect(input,iso){var sel=selOf(input);if(!sel)return;
  for(var i=0;i<sel.options.length;i++){if(sel.options[i].value.split(':')[0]===iso){sel.selectedIndex=i;return;}}}
function normalize(input,report){
  var sel=selOf(input),c=current(sel);
  var p=parsePhone(input.value,c.iso,c.dial,knownOf(sel));
  if(p.ok){clearError(input);if(p.iso!==c.iso)syncSelect(input,p.iso);
    input.placeholder='+'+p.dial;setValue(input,p.value);return true;}
  if(p.empty&&!report){clearError(input);return false;}
  showError(input,p.empty?MSG.empty:((p.iso||c.iso)==='AE'?MSG.ae:MSG.bad));
  if(report&&input.reportValidity)input.reportValidity();
  return false;}
function wireSelect(sel,input){
  if(sel.dataset.tfPhoneWired)return;sel.dataset.tfPhoneWired='1';
  sel.addEventListener('click',function(e){e.stopPropagation();});
  sel.addEventListener('change',function(){
    var prev=sel.dataset.tfPrev||'AE:971',pp=prev.split(':');
    var c=current(sel);sel.dataset.tfPrev=sel.value;
    input.placeholder='+'+c.dial;
    if(!digits(input.value).trim()){clearError(input);return;}
    var local=localOf(input.value,pp[0],pp[1],knownOf(sel));
    var p=parsePhone(local,c.iso,c.dial,knownOf(sel));
    if(p.ok){clearError(input);setValue(input,p.value);}
    else{setValue(input,'+'+c.dial+local);showError(input,c.iso==='AE'?MSG.ae:MSG.bad);}
  });}
function wire(input){
  var wrap=input.parentElement;if(!wrap)return;
  wrap.classList.add('tf-phone-wrap');wrap.setAttribute('dir','ltr');
  var sel=selOf(input);
  if(!sel&&templateOptions){sel=document.createElement('select');
    sel.className='tf-phone-country';sel.setAttribute('aria-label',MSG.country);
    sel.setAttribute('dir','ltr');sel.innerHTML=templateOptions;
    wrap.insertBefore(sel,input);}
  if(sel){if(!sel.dataset.tfPrev)sel.dataset.tfPrev=sel.value;wireSelect(sel,input);
    input.placeholder='+'+current(sel).dial;}
  if(input.dataset.tfPhoneWired)return;input.dataset.tfPhoneWired='1';
  input.setAttribute('autocomplete','tel');input.setAttribute('inputmode','tel');
  input.setAttribute('dir','ltr');
  input.addEventListener('input',function(){clearError(input);});
  input.addEventListener('change',function(){normalize(input,false);});
  input.addEventListener('blur',function(){normalize(input,false);});}
function scan(){var inputs=document.querySelectorAll('input[type="tel"][name="Phone"]');
  for(var i=0;i<inputs.length;i++)wire(inputs[i]);}
document.addEventListener('submit',function(e){
  var form=e.target;if(!form||!form.querySelectorAll)return;
  var inputs=form.querySelectorAll('input[type="tel"][name="Phone"]');
  for(var i=0;i<inputs.length;i++){
    if(!normalize(inputs[i],true)){e.preventDefault();e.stopPropagation();inputs[i].focus();return;}}
},true);
scan();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',scan);
window.addEventListener('load',scan);
var timer=null;
new MutationObserver(function(){if(timer)return;
  timer=setTimeout(function(){timer=null;scan();},250);})
  .observe(document.documentElement,{childList:true,subtree:true});
})();
</script>'''

def flag(iso):
    return ''.join(chr(0x1F1E6 + ord(c) - 65) for c in iso)

def select_html(lang):
    ar = lang == 'ar'
    opts = []
    for iso, dial, en, ar_name in COUNTRIES:
        name = ar_name if ar else en
        sel = ' selected' if iso == 'AE' else ''
        # Owner rule: flag beside the dialling code only -- no long country name, no AE.
        # The name stays in title/aria-label for screen readers and the opened list tooltip.
        opts.append(f'<option value="{iso}:{dial}" data-iso="{iso}" data-dial="{dial}" '
                    f'title="{html.escape(name)}" aria-label="{html.escape(name)} +{dial}"{sel}>'
                    f'{flag(iso)} +{dial}</option>')
    label = 'الدولة' if ar else 'Country'
    return (f'<select class="tf-phone-country" aria-label="{label}" dir="ltr">'
            + ''.join(opts) + '</select>')

PHONE_INPUT = re.compile(r'<input\b[^>]*\btype="tel"[^>]*\bname="Phone"[^>]*>')
OLD_SELECT = re.compile(r'<select class="tf-phone-country"[^>]*>.*?</select>', re.S)
OLD_STYLE = re.compile(r'<style id="tf-phone-css">.*?</style>', re.S)
OLD_SCRIPT = re.compile(r'<script id="tf-phone-js">.*?</script>', re.S)

base = pathlib.Path(__file__).resolve().parent.parent / 'website'
if not base.is_dir():
    base = pathlib.Path.cwd()
jobs = [(base / 'company-formation-dubai.html', 'en'),
        (base / 'ar' / 'company-formation-dubai.html', 'ar')]

done = []
for path, lang in jobs:
    s = path.read_text(encoding='utf-8')
    s = OLD_SCRIPT.sub('', OLD_STYLE.sub('', OLD_SELECT.sub('', s)))
    found = PHONE_INPUT.findall(s)
    assert len(found) == 3, (path, len(found))
    assert s.count('</body>') == 1, path
    picker = select_html(lang)
    s = PHONE_INPUT.sub(lambda m: picker + m.group(0), s)
    s = s.replace('</body>', CSS + JS + '</body>', 1)
    done.append((path, s))

for path, s in done:  # write only after both pages processed cleanly
    path.write_text(s, encoding='utf-8')
    print(path, 'phone fields:', len(PHONE_INPUT.findall(s)),
          'pickers:', s.count('class="tf-phone-country"'),
          'options per picker:', len(COUNTRIES))
print('injected', len(done))
