-- Questionnaire et horaires d'accueil : textes dans les 7 langues (avant : français et anglais seulement).
-- Ne touche que le questionnaire par défaut (ids fixes du seed) et la structure de démonstration.
update public.questions set label = '{"fr": "Quels équipements sont toujours en service chez vous ?", "en": "Which items are still in use in your home?", "ar": "ما هي التجهيزات التي ما زالت تعمل في منزلك؟", "tr": "Evinizde hangi ürünler hâlâ kullanılıyor?", "sq": "Cilat pajisje janë ende në përdorim në shtëpinë tuaj?", "de": "Welche Teile sind bei Ihnen noch im Einsatz?", "ro": "Ce echipamente sunt încă folosite la dvs. acasă?"}'::jsonb where id = '00000000-0000-4000-c000-000000000001';
update public.questions set label = '{"fr": "Avez-vous plus de confort cet hiver ?", "en": "Is your home more comfortable this winter?", "ar": "هل أصبح منزلك أكثر راحة هذا الشتاء؟", "tr": "Bu kış evinizde daha konforlu musunuz?", "sq": "A keni më shumë rehati këtë dimër?", "de": "Ist es bei Ihnen diesen Winter komfortabler?", "ro": "Aveți mai mult confort în această iarnă?"}'::jsonb where id = '00000000-0000-4000-c000-000000000002';
update public.questions set label = '{"fr": "Vos factures ont-elles baissé ?", "en": "Have your bills gone down?", "ar": "هل انخفضت فواتيرك؟", "tr": "Faturalarınız düştü mü?", "sq": "Janë ulur faturat tuaja?", "de": "Sind Ihre Rechnungen gesunken?", "ro": "Facturile dvs. au scăzut?"}'::jsonb where id = '00000000-0000-4000-c000-000000000003';
update public.questions set label = '{"fr": "Une remarque ou une difficulté ?", "en": "Any comment or difficulty?", "ar": "هل لديك ملاحظة أو صعوبة؟", "tr": "Bir yorumunuz ya da zorlandığınız bir şey var mı?", "sq": "Keni ndonjë vërejtje apo vështirësi?", "de": "Eine Anmerkung oder eine Schwierigkeit?", "ro": "O observație sau o dificultate?"}'::jsonb where id = '00000000-0000-4000-c000-000000000004';

-- Options : chaque option reçoit ses libellés dans les 7 langues, par valeur.
update public.questions q
set options = (
  select jsonb_agg(jsonb_set(o, '{label}', coalesce((select i.label from (values
  ('ampoule', '{"fr": "Ampoule LED", "en": "LED bulb", "ar": "مصباح LED", "tr": "LED ampul", "sq": "Llambë LED", "de": "LED-Lampe", "ro": "Bec LED"}'::jsonb),
  ('coupe-veille', '{"fr": "Bloc coupe-veille", "en": "Switch power strip", "ar": "مشترك بمفتاح قطع الاستعداد", "tr": "Bekleme kesici priz", "sq": "Prizë me ndërprerës", "de": "Steckerleiste mit Schalter", "ro": "Prelungitor cu întrerupător"}'::jsonb),
  ('robinet', '{"fr": "Kit robinet", "en": "Tap kit", "ar": "عدة الصنبور", "tr": "Musluk seti", "sq": "Set për rubinetin", "de": "Wasserhahn-Set", "ro": "Set pentru robinet"}'::jsonb),
  ('joint', '{"fr": "Joint isolant", "en": "Insulating seal", "ar": "شريط عزل", "tr": "Yalıtım contası", "sq": "Gomë izoluese", "de": "Dichtungsband", "ro": "Garnitură izolatoare"}'::jsonb),
  ('bas-de-porte', '{"fr": "Bas de porte", "en": "Door draught stopper", "ar": "سدّادة أسفل الباب", "tr": "Kapı altı rüzgârlığı", "sq": "Mbyllës nën derë", "de": "Türdichtung", "ro": "Opritor de ușă"}'::jsonb),
  ('thermometre', '{"fr": "Thermomètre", "en": "Thermometer", "ar": "ميزان الحرارة", "tr": "Termometre", "sq": "Termometër", "de": "Thermometer", "ro": "Termometru"}'::jsonb),
  ('sablier', '{"fr": "Sablier de douche", "en": "Shower timer", "ar": "ساعة رملية للدش", "tr": "Duş kum saati", "sq": "Orë rëre për dush", "de": "Duschsanduhr", "ro": "Clepsidră pentru duș"}'::jsonb),
  ('oui', '{"fr": "Oui", "en": "Yes", "ar": "نعم", "tr": "Evet", "sq": "Po", "de": "Ja", "ro": "Da"}'::jsonb),
  ('non', '{"fr": "Non", "en": "No", "ar": "لا", "tr": "Hayır", "sq": "Jo", "de": "Nein", "ro": "Nu"}'::jsonb),
  ('pas_vu', '{"fr": "Pas encore vérifié", "en": "Not checked yet", "ar": "لم أتحقق بعد", "tr": "Henüz kontrol etmedim", "sq": "Ende nuk e kam kontrolluar", "de": "Noch nicht nachgesehen", "ro": "Încă nu am verificat"}'::jsonb)
  ) as i(value, label) where i.value = o->>'value'), o->'label')) order by ord)
  from jsonb_array_elements(q.options) with ordinality as t(o, ord)
)
where q.questionnaire_id = '00000000-0000-4000-b000-000000000001' and jsonb_array_length(q.options) > 0;

update public.partners set contact_hours = '{"fr": "Du lundi au vendredi, 9 h à 12 h", "en": "Monday to Friday, 9 am to 12 pm", "ar": "من الاثنين إلى الجمعة، من 9 صباحًا إلى 12 ظهرًا", "tr": "Pazartesi–Cuma, 09.00–12.00", "sq": "Nga e hëna në të premte, 9:00–12:00", "de": "Montag bis Freitag, 9 bis 12 Uhr", "ro": "De luni până vineri, 9–12"}'::jsonb where contact_hours->>'fr' = 'Du lundi au vendredi, 9 h à 12 h';
