-- Données de test (base locale uniquement, jamais en production).
-- Rejoué par `npx supabase db reset`.

insert into public.partners (id, code, name, contact_phone, contact_hours, contact_place) values
  ('00000000-0000-4000-a000-000000000001', 'mulhouse', 'CCAS de Mulhouse', '03 89 00 00 00',
   '{"fr": "Du lundi au vendredi, 9 h à 12 h", "en": "Monday to Friday, 9 am to 12 pm", "ar": "من الاثنين إلى الجمعة، من 9 صباحًا إلى 12 ظهرًا", "tr": "Pazartesi–Cuma, 09.00–12.00", "sq": "Nga e hëna në të premte, 9:00–12:00", "de": "Montag bis Freitag, 9 bis 12 Uhr", "ro": "De luni până vineri, 9–12"}', 'Accueil du CCAS (adresse fictive)'),
  ('00000000-0000-4000-a000-000000000002', 'demo', 'Structure de démonstration', null, null, null);

-- Questionnaire de suivi à 3 mois (cahier des charges, écran 5), commun à tous les partenaires
insert into public.questionnaires (id, title, status) values
  ('00000000-0000-4000-b000-000000000001', 'Bilan à 3 mois', 'published');

insert into public.questions (id, questionnaire_id, position, type, required, label, options) values
  ('00000000-0000-4000-c000-000000000001', '00000000-0000-4000-b000-000000000001', 1, 'multiple', true,
   '{"fr": "Quels équipements sont toujours en service chez vous ?", "en": "Which items are still in use in your home?", "ar": "ما هي التجهيزات التي ما زالت تعمل في منزلك؟", "tr": "Evinizde hangi ürünler hâlâ kullanılıyor?", "sq": "Cilat pajisje janë ende në përdorim në shtëpinë tuaj?", "de": "Welche Teile sind bei Ihnen noch im Einsatz?", "ro": "Ce echipamente sunt încă folosite la dvs. acasă?"}',
   '[
     {"value": "ampoule", "label": {"fr": "Ampoule LED", "en": "LED bulb", "ar": "مصباح LED", "tr": "LED ampul", "sq": "Llambë LED", "de": "LED-Lampe", "ro": "Bec LED"}},
     {"value": "coupe-veille", "label": {"fr": "Bloc coupe-veille", "en": "Switch power strip", "ar": "مشترك بمفتاح قطع الاستعداد", "tr": "Bekleme kesici priz", "sq": "Prizë me ndërprerës", "de": "Steckerleiste mit Schalter", "ro": "Prelungitor cu întrerupător"}},
     {"value": "robinet", "label": {"fr": "Kit robinet", "en": "Tap kit", "ar": "عدة الصنبور", "tr": "Musluk seti", "sq": "Set për rubinetin", "de": "Wasserhahn-Set", "ro": "Set pentru robinet"}},
     {"value": "joint", "label": {"fr": "Joint isolant", "en": "Insulating seal", "ar": "شريط عزل", "tr": "Yalıtım contası", "sq": "Gomë izoluese", "de": "Dichtungsband", "ro": "Garnitură izolatoare"}},
     {"value": "bas-de-porte", "label": {"fr": "Bas de porte", "en": "Door draught stopper", "ar": "سدّادة أسفل الباب", "tr": "Kapı altı rüzgârlığı", "sq": "Mbyllës nën derë", "de": "Türdichtung", "ro": "Opritor de ușă"}},
     {"value": "thermometre", "label": {"fr": "Thermomètre", "en": "Thermometer", "ar": "ميزان الحرارة", "tr": "Termometre", "sq": "Termometër", "de": "Thermometer", "ro": "Termometru"}},
     {"value": "sablier", "label": {"fr": "Sablier de douche", "en": "Shower timer", "ar": "ساعة رملية للدش", "tr": "Duş kum saati", "sq": "Orë rëre për dush", "de": "Duschsanduhr", "ro": "Clepsidră pentru duș"}}
   ]'),
  ('00000000-0000-4000-c000-000000000002', '00000000-0000-4000-b000-000000000001', 2, 'faces3', true,
   '{"fr": "Avez-vous plus de confort cet hiver ?", "en": "Is your home more comfortable this winter?", "ar": "هل أصبح منزلك أكثر راحة هذا الشتاء؟", "tr": "Bu kış evinizde daha konforlu musunuz?", "sq": "A keni më shumë rehati këtë dimër?", "de": "Ist es bei Ihnen diesen Winter komfortabler?", "ro": "Aveți mai mult confort în această iarnă?"}', '[]'),
  ('00000000-0000-4000-c000-000000000003', '00000000-0000-4000-b000-000000000001', 3, 'single', true,
   '{"fr": "Vos factures ont-elles baissé ?", "en": "Have your bills gone down?", "ar": "هل انخفضت فواتيرك؟", "tr": "Faturalarınız düştü mü?", "sq": "Janë ulur faturat tuaja?", "de": "Sind Ihre Rechnungen gesunken?", "ro": "Facturile dvs. au scăzut?"}',
   '[
     {"value": "oui", "label": {"fr": "Oui", "en": "Yes", "ar": "نعم", "tr": "Evet", "sq": "Po", "de": "Ja", "ro": "Da"}},
     {"value": "non", "label": {"fr": "Non", "en": "No", "ar": "لا", "tr": "Hayır", "sq": "Jo", "de": "Nein", "ro": "Nu"}},
     {"value": "pas_vu", "label": {"fr": "Pas encore vérifié", "en": "Not checked yet", "ar": "لم أتحقق بعد", "tr": "Henüz kontrol etmedim", "sq": "Ende nuk e kam kontrolluar", "de": "Noch nicht nachgesehen", "ro": "Încă nu am verificat"}}
   ]'),
  ('00000000-0000-4000-c000-000000000004', '00000000-0000-4000-b000-000000000001', 4, 'text', false,
   '{"fr": "Une remarque ou une difficulté ?", "en": "Any comment or difficulty?", "ar": "هل لديك ملاحظة أو صعوبة؟", "tr": "Bir yorumunuz ya da zorlandığınız bir şey var mı?", "sq": "Keni ndonjë vërejtje apo vështirësi?", "de": "Eine Anmerkung oder eine Schwierigkeit?", "ro": "O observație sau o dificultate?"}', '[]');

-- 8 réponses de test pour Mulhouse (au-dessus du seuil de 5), 2 pour la démo (en dessous)
do $$
declare
  i int;
  r uuid;
  housings public.housing_size[] := array['t1', 't2_t3', 't4_plus']::public.housing_size[];
  faces text[] := array['bad', 'neutral', 'good'];
  bills text[] := array['oui', 'non', 'pas_vu'];
begin
  for i in 1..10 loop
    insert into public.responses (questionnaire_id, partner_id, lang, housing, submitted_on)
    values (
      '00000000-0000-4000-b000-000000000001',
      case when i <= 8 then '00000000-0000-4000-a000-000000000001'::uuid
           else '00000000-0000-4000-a000-000000000002'::uuid end,
      (array['fr', 'fr', 'fr', 'ar', 'tr', 'en', 'sq', 'ro'])[1 + (i % 8)],
      housings[1 + (i % 3)],
      current_date - (i * 3)
    ) returning id into r;

    insert into public.answers (response_id, question_id, value) values
      (r, '00000000-0000-4000-c000-000000000001',
        case when i % 2 = 0 then '["ampoule","coupe-veille","thermometre"]'::jsonb
             else '["ampoule","robinet","joint","sablier"]'::jsonb end),
      (r, '00000000-0000-4000-c000-000000000002', to_jsonb(faces[1 + (i % 3)])),
      (r, '00000000-0000-4000-c000-000000000003', to_jsonb(bills[1 + (i % 3)]));
    if i % 4 = 0 then
      insert into public.answers (response_id, question_id, value)
      values (r, '00000000-0000-4000-c000-000000000004', '"Le bas de porte se décolle un peu."');
    end if;
  end loop;
end $$;

insert into public.faq_views (faq_node_id, lang, partner_id, viewed_on) values
  ('robinet.fuite', 'fr', '00000000-0000-4000-a000-000000000001', current_date - 2),
  ('robinet.fuite', 'ar', '00000000-0000-4000-a000-000000000001', current_date - 1),
  ('bas-de-porte.decolle', 'fr', '00000000-0000-4000-a000-000000000001', current_date),
  ('ampoule.recyclage', 'tr', null, current_date);

-- Comptes du back-office : une invitation, puis la personne se connecte par lien e-mail
-- (Supabase Studio local : http://127.0.0.1:54324 pour lire les e-mails). Exemple :
insert into public.staff_invites (email, role, is_superadmin, display_name) values
  ('admin@local.test', 'association', true, 'Super-admin (local)');
insert into public.staff_invites (email, role, partner_id, display_name) values
  ('ccas@local.test', 'partner', '00000000-0000-4000-a000-000000000001', 'CCAS de Mulhouse (local)');
