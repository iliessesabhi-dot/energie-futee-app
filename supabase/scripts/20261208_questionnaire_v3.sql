-- Questionnaire « Bilan à 3 mois », version du cahier des charges V3 (8 déc. 2026) : 12 écrans, 2 à 3 minutes,
-- toutes les questions obligatoires sauf les « Précisez » et le commentaire final. 4 langues (fr, en, ar, tr).
-- À lancer UNE fois sur la base de production, APRÈS supabase/scripts/20261207_questionnaire_bilan_3_mois.sql.
-- Règles de l'éditeur respectées : rien n'est supprimé, une question qui change de sens est désactivée et remplacée
-- (replaces_question_id) ; les questions gardées (équipements, recommandation, commentaire) gardent leur type et leurs valeurs.
-- « Précisez » : question texte facultative placée juste après une question à choix qui a l'option « autre » ;
-- l'app l'affiche sur le même écran, seulement si « autre » est coché (src/features/questionnaire/logic.ts, toScreens).
begin;

-- Désactivées : confort à 3 visages (02), freins V2 (05), habitude du soir (06), factures V2 (03, déjà désactivée)
update public.questions set active = false, position = 90 where id = '00000000-0000-4000-c000-000000000002';
update public.questions set active = false, position = 91 where id = '00000000-0000-4000-c000-000000000005';
update public.questions set active = false, position = 92 where id = '00000000-0000-4000-c000-000000000006';
update public.questions set active = false, position = 93 where id = '00000000-0000-4000-c000-000000000003';

update public.questions set position = 1, required = true, active = true, label = '{"fr": "Quels équipements du kit sont installés chez vous ?", "en": "Which items from the kit are installed in your home?", "ar": "ما هي معدات العدّة المركّبة في منزلك؟", "tr": "Kitteki hangi ekipmanlar evinizde takılı?"}'::jsonb,
       options = '[{"value": "thermometre", "label": {"fr": "Thermomètre", "en": "Thermometer", "ar": "مقياس حرارة", "tr": "Termometre"}}, {"value": "sablier", "label": {"fr": "Sablier de douche", "en": "Shower timer", "ar": "ساعة رملية للدُّش", "tr": "Duş kum saati"}}, {"value": "coupe-veille", "label": {"fr": "Bloc de prises", "en": "Power strip", "ar": "مقبس متعدد", "tr": "Çoklu priz"}}, {"value": "ampoule", "label": {"fr": "Ampoule LED", "en": "LED bulb", "ar": "مصباح LED", "tr": "LED ampul"}}, {"value": "robinet", "label": {"fr": "Kit robinet", "en": "Tap kit", "ar": "عدّة الحنفية", "tr": "Musluk kiti"}}, {"value": "bas-de-porte", "label": {"fr": "Bas de porte", "en": "Door draught stopper", "ar": "عازل أسفل الباب", "tr": "Kapı altı fitili"}}, {"value": "joint", "label": {"fr": "Joint portes et fenêtres", "en": "Door and window seal", "ar": "شريط عزل للأبواب والنوافذ", "tr": "Kapı ve pencere contası"}}, {"value": "aucun", "label": {"fr": "Aucun pour l''instant", "en": "None yet", "ar": "لا شيء حتى الآن", "tr": "Şimdilik hiçbiri"}}]'::jsonb
 where id = '00000000-0000-4000-c000-000000000001';

insert into public.questions (id, questionnaire_id, position, type, label, options, required, active, replaces_question_id)
select '00000000-0000-4000-c000-000000000008'::uuid, questionnaire_id, 2, 'multiple'::public.question_type, '{"fr": "Si un équipement n''est pas posé, pourquoi ?", "en": "If an item is not installed, why not?", "ar": "إذا كانت هناك معدّة غير مركّبة، فلماذا؟", "tr": "Takılmayan bir ekipman varsa, neden?"}'::jsonb,
       '[{"value": "tout_pose", "label": {"fr": "Tout est posé", "en": "Everything is installed", "ar": "كل شيء مركّب", "tr": "Hepsi takıldı"}}, {"value": "pas_adapte", "label": {"fr": "Pas adapté à mon logement", "en": "Not suited to my home", "ar": "غير مناسب لمسكني", "tr": "Evime uygun değil"}}, {"value": "trop_difficile", "label": {"fr": "Trop difficile à poser", "en": "Too hard to install", "ar": "تركيبه صعب جدًا", "tr": "Takması çok zor"}}, {"value": "peur_abimer", "label": {"fr": "Peur d''abîmer le logement", "en": "Afraid of damaging my home", "ar": "أخاف أن أُتلف المسكن", "tr": "Eve zarar vermekten korkuyorum"}}, {"value": "pas_le_temps", "label": {"fr": "Pas eu le temps", "en": "Have not had the time", "ar": "لم يكن لديّ وقت", "tr": "Zamanım olmadı"}}, {"value": "pas_utile", "label": {"fr": "Pas utile", "en": "Not useful", "ar": "غير مفيد", "tr": "Gerekli değil"}}, {"value": "autre", "label": {"fr": "Autre raison", "en": "Another reason", "ar": "سبب آخر", "tr": "Başka bir neden"}}]'::jsonb, true, true, '00000000-0000-4000-c000-000000000005'::uuid
  from public.questions where id = '00000000-0000-4000-c000-000000000001'
on conflict (id) do nothing;

insert into public.questions (id, questionnaire_id, position, type, label, options, required, active, replaces_question_id)
select '00000000-0000-4000-c000-000000000009'::uuid, questionnaire_id, 3, 'text'::public.question_type, '{"fr": "Précisez : quel équipement, et pourquoi ?", "en": "Please say which item, and why.", "ar": "وضّح: أي معدّة، ولماذا؟", "tr": "Açıklayın: hangi ekipman ve neden?"}'::jsonb,
       '[]'::jsonb, false, true, null::uuid
  from public.questions where id = '00000000-0000-4000-c000-000000000001'
on conflict (id) do nothing;

insert into public.questions (id, questionnaire_id, position, type, label, options, required, active, replaces_question_id)
select '00000000-0000-4000-c000-000000000010'::uuid, questionnaire_id, 4, 'single'::public.question_type, '{"fr": "La pose du kit, c''était :", "en": "Installing the kit was:", "ar": "تركيب العدّة كان:", "tr": "Kiti takmak:"}'::jsonb,
       '[{"value": "tres_facile", "label": {"fr": "Très facile", "en": "Very easy", "ar": "سهلًا جدًا", "tr": "Çok kolaydı"}}, {"value": "facile", "label": {"fr": "Facile", "en": "Easy", "ar": "سهلًا", "tr": "Kolaydı"}}, {"value": "un_peu_difficile", "label": {"fr": "Un peu difficile", "en": "A bit difficult", "ar": "صعبًا قليلًا", "tr": "Biraz zordu"}}, {"value": "tres_difficile", "label": {"fr": "Très difficile", "en": "Very difficult", "ar": "صعبًا جدًا", "tr": "Çok zordu"}}, {"value": "non_concerne", "label": {"fr": "Je n''ai rien posé", "en": "I did not install anything", "ar": "لم أركّب شيئًا", "tr": "Hiçbir şey takmadım"}}]'::jsonb, true, true, null::uuid
  from public.questions where id = '00000000-0000-4000-c000-000000000001'
on conflict (id) do nothing;

insert into public.questions (id, questionnaire_id, position, type, label, options, required, active, replaces_question_id)
select '00000000-0000-4000-c000-000000000011'::uuid, questionnaire_id, 5, 'multiple'::public.question_type, '{"fr": "Quels nouveaux gestes faites-vous depuis le kit ?", "en": "What new habits have you taken up since the kit?", "ar": "ما العادات الجديدة التي تقوم بها منذ استلام العدّة؟", "tr": "Kitten beri hangi yeni alışkanlıkları edindiniz?"}'::jsonb,
       '[{"value": "eteint_bloc", "label": {"fr": "J''éteins le bloc de prises la nuit", "en": "I switch off the power strip at night", "ar": "أطفئ المقبس المتعدد في الليل", "tr": "Geceleri çoklu prizi kapatıyorum"}}, {"value": "surveille_19", "label": {"fr": "Je vérifie les 19 °C avec le thermomètre", "en": "I check for 19 °C with the thermometer", "ar": "أتحقق من 19 درجة بمقياس الحرارة", "tr": "Termometreyle 19 °C''yi kontrol ediyorum"}}, {"value": "douche_5min", "label": {"fr": "Je prends des douches de 5 minutes avec le sablier", "en": "I take 5-minute showers with the timer", "ar": "أستحم 5 دقائق مع الساعة الرملية", "tr": "Kum saatiyle 5 dakikalık duş alıyorum"}}, {"value": "aere_radiateur_coupe", "label": {"fr": "J''aère 5 à 10 minutes, radiateur coupé", "en": "I air the room for 5 to 10 minutes with the heater off", "ar": "أهوّي من 5 إلى 10 دقائق والمدفأة مطفأة", "tr": "Kalorifer kapalıyken 5-10 dakika havalandırıyorum"}}, {"value": "radiateurs_degages", "label": {"fr": "Je ne couvre plus mes radiateurs", "en": "I no longer cover my heaters", "ar": "لم أعد أغطي المدافئ", "tr": "Artık kaloriferlerimin üstünü örtmüyorum"}}, {"value": "autre", "label": {"fr": "Autre geste", "en": "Something else", "ar": "عادة أخرى", "tr": "Başka bir alışkanlık"}}]'::jsonb, true, true, '00000000-0000-4000-c000-000000000006'::uuid
  from public.questions where id = '00000000-0000-4000-c000-000000000001'
on conflict (id) do nothing;

insert into public.questions (id, questionnaire_id, position, type, label, options, required, active, replaces_question_id)
select '00000000-0000-4000-c000-000000000012'::uuid, questionnaire_id, 6, 'text'::public.question_type, '{"fr": "Précisez le geste", "en": "Please describe it", "ar": "وضّح هذه العادة", "tr": "Lütfen açıklayın"}'::jsonb,
       '[]'::jsonb, false, true, null::uuid
  from public.questions where id = '00000000-0000-4000-c000-000000000001'
on conflict (id) do nothing;

insert into public.questions (id, questionnaire_id, position, type, label, options, required, active, replaces_question_id)
select '00000000-0000-4000-c000-000000000013'::uuid, questionnaire_id, 7, 'single'::public.question_type, '{"fr": "Avez-vous moins de courants d''air froid (portes, fenêtres) ?", "en": "Do you feel fewer cold draughts (doors, windows)?", "ar": "هل قلّت تيارات الهواء البارد (الأبواب، النوافذ)؟", "tr": "Soğuk hava akımı (kapı, pencere) azaldı mı?"}'::jsonb,
       '[{"value": "oui_nettement", "label": {"fr": "Oui, nettement", "en": "Yes, clearly", "ar": "نعم، بوضوح", "tr": "Evet, belirgin şekilde"}}, {"value": "un_peu", "label": {"fr": "Un peu", "en": "A little", "ar": "قليلًا", "tr": "Biraz"}}, {"value": "pas_du_tout", "label": {"fr": "Pas du tout", "en": "Not at all", "ar": "لا، أبدًا", "tr": "Hiç azalmadı"}}, {"value": "pas_concerne", "label": {"fr": "Pas concerné", "en": "Does not apply", "ar": "لا ينطبق عليّ", "tr": "Benim için geçerli değil"}}]'::jsonb, true, true, null::uuid
  from public.questions where id = '00000000-0000-4000-c000-000000000001'
on conflict (id) do nothing;

insert into public.questions (id, questionnaire_id, position, type, label, options, required, active, replaces_question_id)
select '00000000-0000-4000-c000-000000000019'::uuid, questionnaire_id, 8, 'single'::public.question_type, '{"fr": "Cet hiver, dans votre logement :", "en": "This winter, in your home:", "ar": "هذا الشتاء، في مسكنك:", "tr": "Bu kış evinizde:"}'::jsonb,
       '[{"value": "souvent_froid", "label": {"fr": "🥶 J''ai souvent froid", "en": "🥶 I am often cold", "ar": "🥶 أشعر بالبرد كثيرًا", "tr": "🥶 Sık sık üşüyorum"}}, {"value": "moyen", "label": {"fr": "😐 C''est moyen", "en": "😐 It is so-so", "ar": "😐 الوضع متوسط", "tr": "😐 İdare eder"}}, {"value": "plus_chaud", "label": {"fr": "😊 J''ai plus chaud", "en": "😊 I am warmer", "ar": "😊 أشعر بدفء أكبر", "tr": "😊 Daha sıcak"}}]'::jsonb, true, true, '00000000-0000-4000-c000-000000000002'::uuid
  from public.questions where id = '00000000-0000-4000-c000-000000000001'
on conflict (id) do nothing;

insert into public.questions (id, questionnaire_id, position, type, label, options, required, active, replaces_question_id)
select '00000000-0000-4000-c000-000000000014'::uuid, questionnaire_id, 9, 'single'::public.question_type, '{"fr": "Avez-vous moins de buée sur vos fenêtres ?", "en": "Is there less condensation on your windows?", "ar": "هل قلّ البخار المتكاثف على نوافذك؟", "tr": "Pencerelerinizde daha az buğu var mı?"}'::jsonb,
       '[{"value": "oui", "label": {"fr": "Oui", "en": "Yes", "ar": "نعم", "tr": "Evet"}}, {"value": "non", "label": {"fr": "Non", "en": "No", "ar": "لا", "tr": "Hayır"}}, {"value": "non_concerne", "label": {"fr": "Pas concerné", "en": "Does not apply", "ar": "لا ينطبق عليّ", "tr": "Benim için geçerli değil"}}]'::jsonb, true, true, null::uuid
  from public.questions where id = '00000000-0000-4000-c000-000000000001'
on conflict (id) do nothing;

insert into public.questions (id, questionnaire_id, position, type, label, options, required, active, replaces_question_id)
select '00000000-0000-4000-c000-000000000015'::uuid, questionnaire_id, 10, 'single'::public.question_type, '{"fr": "Par rapport à l''hiver dernier, votre facture ou votre consommation est :", "en": "Compared with last winter, your bill or your usage is:", "ar": "مقارنة بالشتاء الماضي، فاتورتك أو استهلاكك:", "tr": "Geçen kışa göre faturanız ya da tüketiminiz:"}'::jsonb,
       '[{"value": "en_baisse", "label": {"fr": "En baisse", "en": "Lower", "ar": "انخفض", "tr": "Düştü"}}, {"value": "stable", "label": {"fr": "Stable, malgré la hausse des prix", "en": "The same, despite higher prices", "ar": "ثابت رغم ارتفاع الأسعار", "tr": "Fiyat artışına rağmen aynı"}}, {"value": "en_hausse", "label": {"fr": "En hausse", "en": "Higher", "ar": "ارتفع", "tr": "Arttı"}}, {"value": "attente_regul", "label": {"fr": "J''attends la facture de régularisation", "en": "I am waiting for the adjustment bill", "ar": "أنتظر فاتورة التسوية", "tr": "Mahsup faturasını bekliyorum"}}, {"value": "ne_sait_pas", "label": {"fr": "Je ne sais pas", "en": "I don''t know", "ar": "لا أعرف", "tr": "Bilmiyorum"}}]'::jsonb, true, true, '00000000-0000-4000-c000-000000000003'::uuid
  from public.questions where id = '00000000-0000-4000-c000-000000000001'
on conflict (id) do nothing;

insert into public.questions (id, questionnaire_id, position, type, label, options, required, active, replaces_question_id)
select '00000000-0000-4000-c000-000000000016'::uuid, questionnaire_id, 11, 'single'::public.question_type, '{"fr": "Grâce à l''application, savez-vous vers qui vous tourner si vous avez du mal à payer l''énergie ?", "en": "Thanks to the app, do you know who to turn to if you struggle to pay for energy?", "ar": "بفضل التطبيق، هل تعرف إلى من تتوجه إذا صعب عليك دفع فواتير الطاقة؟", "tr": "Uygulama sayesinde, enerji faturanızı ödemekte zorlanırsanız kime başvuracağınızı biliyor musunuz?"}'::jsonb,
       '[{"value": "oui", "label": {"fr": "Oui, c''est plus clair", "en": "Yes, it is clearer", "ar": "نعم، الأمر أوضح الآن", "tr": "Evet, artık daha net"}}, {"value": "non", "label": {"fr": "Non", "en": "No", "ar": "لا", "tr": "Hayır"}}, {"value": "besoin_aide", "label": {"fr": "J''ai toujours besoin d''aide", "en": "I still need help", "ar": "ما زلت بحاجة إلى مساعدة", "tr": "Hâlâ yardıma ihtiyacım var"}}]'::jsonb, true, true, null::uuid
  from public.questions where id = '00000000-0000-4000-c000-000000000001'
on conflict (id) do nothing;

insert into public.questions (id, questionnaire_id, position, type, label, options, required, active, replaces_question_id)
select '00000000-0000-4000-c000-000000000017'::uuid, questionnaire_id, 12, 'single'::public.question_type, '{"fr": "Qu''est-ce qui vous a le plus aidé ?", "en": "What helped you the most?", "ar": "ما الذي ساعدك أكثر؟", "tr": "Size en çok ne yardımcı oldu?"}'::jsonb,
       '[{"value": "accompagnement", "label": {"fr": "L''aide d''un professionnel pour la pose", "en": "Help from a professional to install it", "ar": "مساعدة شخص مختص في التركيب", "tr": "Takarken bir uzmanın yardımı"}}, {"value": "application", "label": {"fr": "L''application", "en": "The app", "ar": "التطبيق", "tr": "Uygulama"}}, {"value": "reseaux_sociaux", "label": {"fr": "Les réseaux sociaux", "en": "Social media", "ar": "مواقع التواصل الاجتماعي", "tr": "Sosyal medya"}}, {"value": "autre", "label": {"fr": "Autre chose", "en": "Something else", "ar": "شيء آخر", "tr": "Başka bir şey"}}]'::jsonb, true, true, null::uuid
  from public.questions where id = '00000000-0000-4000-c000-000000000001'
on conflict (id) do nothing;

insert into public.questions (id, questionnaire_id, position, type, label, options, required, active, replaces_question_id)
select '00000000-0000-4000-c000-000000000018'::uuid, questionnaire_id, 13, 'text'::public.question_type, '{"fr": "Précisez", "en": "Please say what", "ar": "وضّح", "tr": "Lütfen belirtin"}'::jsonb,
       '[]'::jsonb, false, true, null::uuid
  from public.questions where id = '00000000-0000-4000-c000-000000000001'
on conflict (id) do nothing;

update public.questions set position = 14, required = true, active = true, label = '{"fr": "Conseilleriez-vous ce kit à un proche ou à un voisin ?", "en": "Would you recommend this kit to a friend, relative or neighbour?", "ar": "هل تنصح أحد أقاربك أو جيرانك بهذه العدّة؟", "tr": "Bu kiti bir yakınınıza ya da komşunuza önerir misiniz?"}'::jsonb,
       options = '[{"value": "oui", "label": {"fr": "Oui", "en": "Yes", "ar": "نعم", "tr": "Evet"}}, {"value": "non", "label": {"fr": "Non", "en": "No", "ar": "لا", "tr": "Hayır"}}]'::jsonb
 where id = '00000000-0000-4000-c000-000000000007';

update public.questions set position = 15, required = false, active = true, label = '{"fr": "Un commentaire ou une idée pour améliorer le kit ?", "en": "Any comment or idea to improve the kit?", "ar": "هل لديك تعليق أو فكرة لتحسين العدّة؟", "tr": "Kiti geliştirmek için bir yorumunuz ya da fikriniz var mı?"}'::jsonb
 where id = '00000000-0000-4000-c000-000000000004';

commit;
