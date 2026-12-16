/**
 * Customer messages cropped from WhatsApp / Messenger screenshots the owner
 * shared. Each crop shows only the customer's own bubbles: no name, number,
 * profile photo or address (the privacy policy promises this). `text` is the
 * message word for word, used as the image's alt text.
 */
export type ReviewShot = { src: string; width: number; height: number; text: string }
export type CustomerReview = { shot: ReviewShot; before?: ReviewShot; via: 'واتساب' | 'مسنجر' }

export const CUSTOMER_REVIEWS: CustomerReview[] = [
  { shot: { src: '/reviews/r01.webp', width: 720, height: 338, text: 'وصلني الثوب كتير كتير حلو صراحه انصدمت انو حلو هالقد وقماشته تقيله ❤️' }, via: 'واتساب', before: { src: '/reviews/r01-before.webp', width: 720, height: 150, text: 'انا عندي رعب من الاونلاين عشان القماشه ان شاء الله يطلع حلو' } },
  { shot: { src: '/reviews/r02.webp', width: 720, height: 414, text: 'يسلمو كثير عالمصداقية، الثوب وصلني بيجنن، لقماشة واللون نفسو، شكراً جد يا ريت كل الصفحات هيك تكون صادقة، رح اعتمدكم ❤️' }, via: 'واتساب' },
  { shot: { src: '/reviews/r03.webp', width: 720, height: 559, text: 'وصل الثوب و القياس ممتاز، ما اروع التواب، حكي للكل عنكم، اول مرة اشتري من الضفة اون لاين و اتوفقت' }, via: 'واتساب' },
  { shot: { src: '/reviews/r04.webp', width: 720, height: 575, text: 'يسلمو وصلني زي الي ع الصوره واحلى تغليف وترتيب وسرعه توصيل' }, via: 'مسنجر' },
  { shot: { src: '/reviews/r05.webp', width: 720, height: 262, text: 'شكرا كتير انا كنت خايفه صراحة بس طلع رهيب على اللبس، الله يباركلكم' }, via: 'واتساب' },
  { shot: { src: '/reviews/r06.webp', width: 720, height: 336, text: 'بالنسبة للثوب يسلمو ايديكي بجنن واجا بالظبط' }, via: 'واتساب' },
  { shot: { src: '/reviews/r07.webp', width: 720, height: 109, text: 'شكراً الكم وصلني الثوب حلو كتير متل ما شفتوا على الفيديو 💝' }, via: 'واتساب' },
  { shot: { src: '/reviews/r08.webp', width: 720, height: 153, text: 'السلام عليكم، يسلمو ايديكم على الثوب ما شاء الله ما أحلاه على اللبس' }, via: 'واتساب' },
  { shot: { src: '/reviews/r09.webp', width: 720, height: 367, text: 'وصلني الثوب وبجننن، بظاعتكم توب 😍🥰' }, via: 'واتساب' },
  { shot: { src: '/reviews/r10.webp', width: 720, height: 153, text: 'مسا الخير يعطيكم العافيه وصلني لثواب ماشاء الله تبارك الرحمن الله يباركلكم في تعبكم ورزقكم يارب' }, via: 'واتساب' },
  { shot: { src: '/reviews/r11.webp', width: 720, height: 368, text: 'وصل الفستان، يسلم ايديكم، كتير مرتب، يعطيكم العافيه' }, via: 'واتساب' },
  { shot: { src: '/reviews/r12.webp', width: 720, height: 109, text: 'مساء الخير اليوم بس وصلتني الطلبيه عنجد كثير حلوه يسلموووو' }, via: 'واتساب' },
  { shot: { src: '/reviews/r13.webp', width: 720, height: 96, text: 'وصلني الثوب بجنن ربنا يباركلكم ويرزقكم' }, via: 'واتساب' },
  { shot: { src: '/reviews/r14.webp', width: 720, height: 96, text: 'يسلم اديكم ثوب بجنن الله يباركلكم' }, via: 'واتساب' },
  { shot: { src: '/reviews/r15.webp', width: 720, height: 64, text: 'يسلمو وصل الثوب بجنن' }, via: 'واتساب' },
  { shot: { src: '/reviews/r16.webp', width: 720, height: 81, text: 'يسعد مساكي يسلمو ع ثوب طلع بجنن' }, via: 'واتساب' },
  { shot: { src: '/reviews/r17.webp', width: 720, height: 142, text: 'وصل يسلمو، كثير حلو' }, via: 'واتساب' },
]
