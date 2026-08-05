/**
 * 英語の文法項目（入門）。
 *
 * 日本語話者が実際につまずく所だけを選んでいる。
 * 網羅より「間違えたときに読んで腑に落ちること」を優先した。
 */

import type { GrammarPoint } from '@/domain/types';

export const EN_GRAMMAR: readonly GrammarPoint[] = [
  {
    id: 'en-g-be',
    courseId: 'en',
    unitId: 'en-u2',
    anchorCardId: 'en-c-imfine',
    title: 'be動詞 — 主語によって形が変わる',
    pattern: 'I am / You are / He is',
    summary: '「わたしは〜です」の「です」にあたる。主語ごとに am / are / is を使い分ける。',
    explanation: [
      '日本語の「です」は主語が変わっても形が変わりませんが、英語の be 動詞は変わります。I am、you are、he / she / it is の 3 つをまず覚えます。',
      '会話では I am → I’m、you are → you’re のように縮めるのが普通です。書き言葉でも自然な短縮です。',
      '否定は be 動詞の後ろに not を置きます。I am not tired.（疲れていません）',
    ],
    examples: [
      { text: "I'm fine.", reading: 'アイム ファイン', translation: '元気です。' },
      { text: "She's my friend.", reading: 'シーズ マイ フレンド', translation: '彼女はわたしの友だちです。' },
    ],
    pitfalls: ['I fine. × → I am fine. ○（形容詞の前でも be 動詞は省けない）'],
    fillQuizzes: [
      { sentence: 'I ___ fine.', answer: 'am', distractors: ['is', 'are', 'be'], translation: '元気です。' },
      { sentence: 'She ___ my teacher.', answer: 'is', distractors: ['am', 'are', 'do'], translation: '彼女はわたしの先生です。' },
    ],
    orderQuizzes: [{ seg: "I am tired", translation: '疲れました。' }],
  },
  {
    id: 'en-g-adjective',
    courseId: 'en',
    unitId: 'en-u2',
    anchorCardId: 'en-c-imhappy',
    title: '形容詞で気持ちを言う',
    pattern: '主語 + be動詞 + 形容詞',
    summary: '「うれしい」は動詞ではなく形容詞。be 動詞とセットで使う。',
    explanation: [
      '日本語の「うれしい」「疲れた」は述語になれますが、英語の happy / tired は形容詞なので、単独では文になりません。be 動詞が要ります。',
      'I am happy. / I am tired. のように、be 動詞 + 形容詞で「〜の状態だ」を表します。',
      '程度を足すときは形容詞の前に very や so を置きます。I’m very tired.（とても疲れました）',
    ],
    examples: [
      { text: "I'm happy.", reading: 'アイム ハッピー', translation: 'しあわせです。' },
      { text: "I'm so tired.", reading: 'アイム ソー タイアード', translation: 'とても疲れました。' },
    ],
    fillQuizzes: [
      { sentence: "I'm ___ tired.", answer: 'so', distractors: ['do', 'am', 'to'], translation: 'とても疲れました。' },
    ],
  },
  {
    id: 'en-g-article',
    courseId: 'en',
    unitId: 'en-u3',
    anchorCardId: 'en-c-book',
    title: '冠詞 a / an / the',
    pattern: 'a + 子音で始まる語 / an + 母音で始まる語 / the + 特定のもの',
    summary: '日本語にない要素。数えられる名詞は、単数なら裸で置かない。',
    explanation: [
      '英語では、数えられる名詞を単数で使うとき、必ず a / an / the / my などを前に置きます。「本を読む」を I read book. とは言えません。',
      'はじめて話に出すものには a / an、すでに話に出た・お互いに分かっているものには the を使います。a book（ある一冊）→ the book（その本）。',
      'a と an は発音で決まります。次の語が母音の音で始まれば an。an apple、an hour（h は発音しないので an）。',
    ],
    examples: [
      { text: "I'm reading a book.", reading: 'アイム リーディング ア ブック', translation: '本を読んでいます。' },
      { text: 'I like the rain.', reading: 'アイ ライク ザ レイン', translation: 'わたしはその雨が好きです。' },
    ],
    pitfalls: ['I have cat. × → I have a cat. ○'],
    fillQuizzes: [
      { sentence: 'I have ___ cat.', answer: 'a', distractors: ['an', 'the', 'to'], translation: 'ねこを飼っています。' },
      { sentence: 'I ate ___ apple.', answer: 'an', distractors: ['a', 'the', 'of'], translation: 'りんごを食べました。' },
    ],
  },
  {
    id: 'en-g-do-question',
    courseId: 'en',
    unitId: 'en-u3',
    anchorCardId: 'en-c-whatdoyoulike',
    title: '一般動詞の疑問文 — do を借りてくる',
    pattern: 'Do you + 動詞 …?',
    summary: 'be 動詞のない文を疑問文にするには do が要る。',
    explanation: [
      'like や go のような一般動詞の文を疑問文にするときは、文頭に do / does を置きます。You like coffee. → Do you like coffee?',
      '主語が he / she / it のときは does を使い、後ろの動詞は原形に戻ります。Does she like coffee?（likes ではない）',
      '疑問詞と組み合わせるときは、疑問詞を先頭に置きます。What do you like?（何が好きですか）',
    ],
    examples: [
      { text: 'Do you like music?', reading: 'ドゥ ユー ライク ミュージック', translation: '音楽は好きですか。' },
      { text: 'What do you like?', reading: 'ワット ドゥ ユー ライク', translation: '何が好きですか。' },
    ],
    pitfalls: ['Does she likes coffee? × → Does she like coffee? ○（does のあとは原形）'],
    fillQuizzes: [
      { sentence: '___ you like music?', answer: 'Do', distractors: ['Are', 'Is', 'Does'], translation: '音楽は好きですか。' },
      { sentence: 'What ___ you like?', answer: 'do', distractors: ['are', 'is', 'does'], translation: '何が好きですか。' },
    ],
  },
  {
    id: 'en-g-where',
    courseId: 'en',
    unitId: 'en-u4',
    anchorCardId: 'en-c-wherestation',
    title: 'Where is …? — 場所をたずねる',
    pattern: 'Where is + 名詞?',
    summary: '疑問詞を先頭に出し、そのあとを疑問文の語順にする。',
    explanation: [
      '場所を聞くときは Where で始めます。そのあとは be 動詞 + 主語の順に入れ替わります。Where is the station?',
      '日本語は「駅はどこですか」と語順が逆なので、慣れるまで意識して並べ替える必要があります。',
      '複数のものなら are を使います。Where are the toilets?',
    ],
    examples: [
      { text: 'Where is the station?', reading: 'ウェア イズ ザ ステーション', translation: '駅はどこですか。' },
      { text: 'Where is the airport?', reading: 'ウェア イズ ジ エアポート', translation: '空港はどこですか。' },
    ],
    fillQuizzes: [
      { sentence: '___ is the station?', answer: 'Where', distractors: ['What', 'Who', 'How'], translation: '駅はどこですか。' },
    ],
    orderQuizzes: [{ seg: 'Where is the station', translation: '駅はどこですか。' }],
  },
  {
    id: 'en-g-howmuch',
    courseId: 'en',
    unitId: 'en-u4',
    anchorCardId: 'en-c-howmuch',
    title: 'How much …? — 値段をたずねる',
    pattern: 'How much is + 名詞?',
    summary: '数えられないものの量、そして値段は how much。',
    explanation: [
      '値段は How much で聞きます。How much is it?（いくらですか）',
      'how much は「量」を聞く形なので、数えられない名詞にも使います。How much water?（どれくらいの水？）',
      '数えられるものの数を聞くときは how many です。How many tickets?（何枚のきっぷ？）',
    ],
    examples: [
      { text: 'How much is it?', reading: 'ハウ マッチ イズ イット', translation: 'いくらですか。' },
      { text: 'How many tickets?', reading: 'ハウ メニー チケッツ', translation: 'きっぷは何枚ですか。' },
    ],
    pitfalls: ['How many is it?（値段に many は使わない）→ How much is it? ○'],
    fillQuizzes: [
      { sentence: 'How ___ is it?', answer: 'much', distractors: ['many', 'long', 'old'], translation: 'いくらですか。' },
    ],
  },
  {
    id: 'en-g-can',
    courseId: 'en',
    unitId: 'en-u4',
    anchorCardId: 'en-c-help',
    title: 'can — できる・してもらえますか',
    pattern: 'Can you + 動詞の原形 …?',
    summary: 'can のあとは必ず原形。ていねいに頼むときにも使う。',
    explanation: [
      'can は「できる」を表しますが、Can you …? の形で「〜してもらえますか」という依頼にもなります。Can you help me?',
      'can の後ろは必ず動詞の原形です。三単現の s も to も付きません。He can swim.（swims ではない）',
      'より丁寧にしたいときは Could you …? を使います。意味は同じで、やわらかくなります。',
    ],
    examples: [
      { text: 'Can you help me?', reading: 'キャン ユー ヘルプ ミー', translation: '助けてもらえますか。' },
      { text: 'I can speak English.', reading: 'アイ キャン スピーク イングリッシュ', translation: '英語が話せます。' },
    ],
    pitfalls: ['Can you to help me? × → Can you help me? ○'],
    fillQuizzes: [
      { sentence: '___ you help me?', answer: 'Can', distractors: ['Are', 'Do', 'Is'], translation: '助けてもらえますか。' },
    ],
  },
  {
    id: 'en-g-wantto',
    courseId: 'en',
    unitId: 'en-u5',
    anchorCardId: 'en-c-iwantto',
    title: 'want to + 動詞 — 〜したい',
    pattern: 'I want to + 動詞の原形',
    summary: '「〜したい」は want のあとに to を挟む。',
    explanation: [
      '「〜したい」は want to + 動詞の原形。I want to go.（行きたい）',
      'to を落とすと意味が変わります。I want you. は「あなたが欲しい」で、動詞が続く形とは別物です。',
      '「〜が欲しい」と名詞を続けるときは to が要りません。I want coffee.（コーヒーが欲しい）',
    ],
    examples: [
      { text: 'I want to go.', reading: 'アイ ウォント トゥ ゴー', translation: '行きたいです。' },
      { text: 'I want to study English.', reading: 'アイ ウォント トゥ スタディ イングリッシュ', translation: '英語を勉強したいです。' },
    ],
    pitfalls: ['I want go. × → I want to go. ○'],
    fillQuizzes: [
      { sentence: 'I want ___ go.', answer: 'to', distractors: ['for', 'at', 'of'], translation: '行きたいです。' },
    ],
    orderQuizzes: [{ seg: 'I want to go', translation: '行きたいです。' }],
  },
  {
    id: 'en-g-lets',
    courseId: 'en',
    unitId: 'en-u6',
    anchorCardId: 'en-c-letsgo',
    title: "Let's + 動詞 — さそう",
    pattern: "Let's + 動詞の原形",
    summary: '「〜しよう」と誘う形。後ろは原形。',
    explanation: [
      "Let's は let us の短縮で、「（一緒に）〜しよう」と誘う言い方です。Let's go.（行こう）",
      "後ろは動詞の原形です。Let's to go. や Let's going. とは言いません。",
      '断るときは Maybe next time.（また今度）などとやわらかく返すのが自然です。',
    ],
    examples: [
      { text: "Let's go.", reading: 'レッツ ゴー', translation: '行こう。' },
      { text: "Let's study together.", reading: 'レッツ スタディ トゥゲザー', translation: '一緒に勉強しよう。' },
    ],
    fillQuizzes: [
      { sentence: "Let's ___ together.", answer: 'study', distractors: ['studying', 'studies', 'studied'], translation: '一緒に勉強しよう。' },
    ],
  },
  {
    id: 'en-g-time-position',
    courseId: 'en',
    unitId: 'en-u6',
    anchorCardId: 'en-c-tomorrow',
    title: '時を表す語の位置',
    pattern: '主語 + 動詞 + 目的語 + 時を表す語',
    summary: '中国語や日本語と違い、英語では文末に置くのが基本。',
    explanation: [
      'today や tomorrow のような語は、ふつう文の最後に置きます。I study English every day.',
      '強調したいときは文頭にも置けます。Tomorrow, I will go.（あすはね、行くよ）',
      '動詞と目的語の間に割り込ませることはできません。I study every day English. は誤りです。',
    ],
    examples: [
      { text: 'I study English every day.', reading: 'アイ スタディ イングリッシュ エブリデイ', translation: '毎日英語を勉強します。' },
      { text: "Let's go tomorrow.", reading: 'レッツ ゴー トゥモロー', translation: 'あした行こう。' },
    ],
    pitfalls: ['I study every day English. × → I study English every day. ○'],
    fillQuizzes: [
      { sentence: "Let's go ___ .", answer: 'tomorrow', distractors: ['to', 'the', 'very'], translation: 'あした行こう。' },
    ],
  },
];
