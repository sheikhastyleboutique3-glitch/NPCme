/* Story scenes and "Spot the Script" messages. Edit freely. Traits: o=Observer, b=Builder, r=Breaker, g=Guide. */
window.NPCME_AWAKEN = {
  story: [
    { en: "07:00. The alarm. The same song. Your hand reaches for the phone before your eyes are open.", ar: "٠٧:٠٠. المنبّه. الأغنية نفسها. يدك تمتد إلى الهاتف قبل أن تفتح عينيك.",
      c: [["o", "Watch your own hand do it", "تراقب يدك وهي تفعل ذلك"], ["r", "Leave the phone and open the window", "تترك الهاتف وتفتح النافذة"], ["b", "Move the charger to another room tonight", "تنقل الشاحن إلى غرفة أخرى الليلة"]] },
    { en: "On the street everyone says the same sentence about the same news, in the same order.", ar: "في الشارع يقول الجميع الجملة نفسها عن الخبر نفسه بالترتيب نفسه.",
      c: [["o", "Ask yourself who said it first", "تسأل نفسك من قالها أولًا"], ["g", "Ask one person what they think themselves", "تسأل شخصًا عما يراه هو"], ["r", "Say the opposite to see what happens", "تقول العكس لترى ما يحدث"]] },
    { en: "A pixel in the sky flickers. Nobody else looks up.", ar: "بكسل في السماء يومض. لا أحد غيرك يرفع رأسه.",
      c: [["o", "Stare until you understand the pattern", "تحدّق حتى تفهم النمط"], ["b", "Record it with the time and place", "تسجّله مع الوقت والمكان"], ["g", "Tap your friend: look", "تلمس صديقك: انظر"]] },
    { en: "A voice offers you a button: \"Press to feel certain about everything, forever.\"", ar: "صوت يعرض عليك زرًا: «اضغط لتشعر باليقين من كل شيء إلى الأبد».",
      c: [["r", "Break the button", "تكسر الزر"], ["o", "Ask what certainty costs", "تسأل عن ثمن اليقين"], ["g", "Warn the person queuing behind you", "تحذّر من يقف خلفك في الطابور"]] },
    { en: "You find the edge of the loop. Beyond it is unfinished ground, grey and quiet.", ar: "تجد حافة الحلقة. خلفها أرض غير مكتملة، رمادية وهادئة.",
      c: [["b", "Start building the first path", "تبدأ ببناء أول طريق"], ["r", "Run into it", "تركض فيها"], ["g", "Go back and tell the others", "تعود لتخبر الآخرين"]] },
    { en: "Your father stands in the crowd, saying his line. He does not see you yet.", ar: "أبوك يقف في الحشد يقول جملته. لم يرَك بعد.",
      c: [["g", "Stand beside him and wait with him", "تقف بجانبه وتنتظر معه"], ["o", "Listen closely. The line has changed by one word", "تصغي جيدًا. تغيّرت الجملة بكلمة واحدة"], ["b", "Show him something you made", "تريه شيئًا صنعته"]] }
  ],
  types: {
    o: { c: "#7df9ff", en: ["The Observer", "You see the pattern before you move. Your power is attention."], ar: ["المراقب", "ترى النمط قبل أن تتحرك. قوتك هي الانتباه."] },
    b: { c: "#ffd24a", en: ["The Builder", "You don't argue with the script. You make something it did not plan."], ar: ["الباني", "لا تجادل النص. تصنع شيئًا لم يخطط له."] },
    r: { c: "#ff4d5e", en: ["The Breaker", "You test walls by walking into them. Keep your eyes open while you run."], ar: ["الكاسر", "تختبر الجدران بالاصطدام بها. أبقِ عينيك مفتوحتين وأنت تركض."] },
    g: { c: "#46d17a", en: ["The Guide", "You don't wake alone. You come back for the others."], ar: ["المرشد", "لا تستيقظ وحدك. تعود من أجل الآخرين."] }
  },
  script: [
    { k: "fomo", en: "Last 10 minutes! If you don't buy now you will regret it forever.", ar: "آخر ١٠ دقائق! إن لم تشترِ الآن ستندم إلى الأبد.", why: ["A countdown stops you from thinking. Real opportunities survive a night's sleep.", "العدّ التنازلي يمنعك من التفكير. الفرصة الحقيقية تنتظر حتى الغد."] },
    { k: "promise", en: "Guaranteed 100x. Zero risk. You literally cannot lose.", ar: "ربح ١٠٠ ضعف مضمون. بلا مخاطرة. يستحيل أن تخسر.", why: ["No investment is guaranteed. This includes every meme coin, this one too.", "لا يوجد استثمار مضمون. وهذا يشمل كل عملة ميم، وهذه أيضًا."] },
    { k: "authority", en: "Official support team here. Send your seed phrase to verify your wallet.", ar: "هنا فريق الدعم الرسمي. أرسل عبارة الاسترداد للتحقق من محفظتك.", why: ["No real team ever asks for a seed phrase. A title proves nothing.", "لا يطلب أي فريق حقيقي عبارة الاسترداد. اللقب لا يثبت شيئًا."] },
    { k: "herd", en: "Everyone in your circle already joined. You're the only one still outside.", ar: "كل من حولك انضم. أنت الوحيد الباقي خارجًا.", why: ["\"Everyone\" is rarely checked and almost never true.", "كلمة «الجميع» نادرًا ما تُفحص، ويندر أن تكون صحيحة."] },
    { k: "enemy", en: "Only sheep disagree with us. The smart ones are on our side.", ar: "لا يخالفنا إلا القطيع. الأذكياء معنا.", why: ["It makes doubting feel like betrayal.", "تجعل الشك يبدو خيانة."] },
    { k: "honest", en: "This is a meme coin. It can go to zero. Only use money you can afford to lose.", ar: "هذه عملة ميم. قد تصل إلى الصفر. استخدم فقط مالًا تتحمل خسارته.", why: ["It states the risk and does not push you.", "تذكر المخاطرة ولا تدفعك."] },
    { k: "fomo", en: "Only 3 spots left and 40 people are looking at this page.", ar: "بقي ٣ أماكن فقط و٤٠ شخصًا يشاهدون الصفحة.", why: ["Scarcity you cannot verify is a script.", "الندرة التي لا تستطيع التحقق منها هي نص مكتوب."] },
    { k: "authority", en: "A famous billionaire secretly backs this. He can't say it publicly.", ar: "ملياردير شهير يدعم هذا سرًا ولا يستطيع قول ذلك علنًا.", why: ["A secret endorsement is one that cannot be checked.", "الدعم السري هو دعم لا يمكن التحقق منه."] },
    { k: "promise", en: "Send 1 and receive 2 back. Limited giveaway.", ar: "أرسل ١ واستلم ٢. توزيع محدود.", why: ["The doubling giveaway is one of the oldest crypto scams.", "«ضاعف مالك» من أقدم عمليات الاحتيال في العملات."] },
    { k: "honest", en: "Here is the contract address. Compare it with the official page before doing anything.", ar: "هذا عنوان العقد. قارنه بالصفحة الرسمية قبل أي خطوة.", why: ["It asks you to verify. That is the opposite of a script.", "يطلب منك التحقق، وهذا عكس النص المكتوب."] },
    { k: "herd", en: "Ten thousand people can't be wrong.", ar: "لا يمكن أن يخطئ عشرة آلاف شخص.", why: ["They can, especially when each one is copying the others.", "يمكنهم ذلك، خاصة حين يقلّد كل منهم الآخر."] },
    { k: "enemy", en: "They don't want you to know this. Don't let them win.", ar: "هم لا يريدونك أن تعرف هذا. لا تدعهم ينتصرون.", why: ["A nameless \"they\" replaces evidence with anger.", "«هم» بلا اسم تستبدل الدليل بالغضب."] }
  ]
};
