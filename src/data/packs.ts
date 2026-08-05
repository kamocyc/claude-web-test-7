/**
 * 分野別パック。
 *
 * カリキュラム本編（HSK など）は「その言語を使う人が最初に必要とする順」に並ぶが、
 * 学習者が興味を持っている順とは限らない。鉄道が好きな人にとっては、
 * 「駅・乗り換え・終電」は初級であろうと最優先の語彙になる。
 *
 * パックは本編の進度と独立して、いつでもつまみ食いできる小さな束として置く。
 * 進捗は本編と同じ SRS に入るので、覚えた語はそのままルミの成長に効く。
 */

import type { Domain } from '@/domain/types';
import { buildDeck, type RawUnit } from './deckBuilder';

export const DOMAINS: readonly Domain[] = [
  {
    id: 'rail',
    name: '鉄道',
    icon: '🚄',
    description: '駅・乗り換え・切符。旅先でいちばん先に必要になることば。',
    line: '電車のことば、いっしょにおぼえよ！わたし、まだ乗ったことないんだ。',
  },
  {
    id: 'it',
    name: 'IT',
    icon: '💻',
    description: 'ログイン・データ・サーバー。仕事でそのまま使うことば。',
    line: 'むずかしそう…でも、きみが使うことばなら覚えたい。',
  },
  {
    id: 'anime',
    name: 'アニメ',
    icon: '🎬',
    description: '主人公・声優・字幕。好きな作品の話をするためのことば。',
    line: 'アニメの話、してみたい！わたしにも教えて？',
  },
];

const ZH_PACKS: readonly RawUnit[] = [
  {
    id: 'p-rail',
    title: '鉄道のことば',
    subtitle: '駅と乗り換え',
    icon: '🚄',
    domain: 'rail',
    cards: [
      { id: 'k-huoche', front: '火车', back: '列車', reading: 'huǒchē', tags: ['travel'] },
      { id: 'k-gaotie', front: '高铁', back: '高速鉄道', reading: 'gāotiě', tags: ['travel'] },
      { id: 'k-ditie', front: '地铁', back: '地下鉄', reading: 'dìtiě', tags: ['travel'] },
      { id: 'k-chezhan', front: '车站', back: '駅', reading: 'chēzhàn', tags: ['travel'] },
      { id: 'k-zhantai', front: '站台', back: 'ホーム', reading: 'zhàntái', tags: ['travel'] },
      { id: 'k-huancheng', front: '换乘', back: '乗り換え', reading: 'huànchéng', tags: ['travel'] },
      { id: 'k-chepiao', front: '车票', back: 'きっぷ', reading: 'chēpiào', tags: ['travel'] },
      { id: 'k-jianpiaokou', front: '检票口', back: '改札口', reading: 'jiǎnpiàokǒu', seg: '检票 口', tags: ['travel'] },
      { id: 'k-mobanche', front: '末班车', back: '終電', reading: 'mòbānchē', seg: '末班 车', tags: ['travel'] },
      { id: 'k-wanadian', front: '晚点', back: '遅延', reading: 'wǎndiǎn', tags: ['travel'] },
      { id: 'k-zuoditiequ', front: '我坐地铁去', back: '地下鉄で行きます', reading: 'wǒ zuò dìtiě qù', seg: '我 坐 地铁 去', example: true, tags: ['travel'] },
      { id: 'k-zainajianpiao', front: '在哪儿换乘', back: 'どこで乗り換えますか', reading: 'zài nǎr huànchéng', seg: '在 哪儿 换乘', example: true, tags: ['travel'] },
    ],
  },
  {
    id: 'p-it',
    title: 'ITのことば',
    subtitle: '仕事でそのまま使う',
    icon: '💻',
    domain: 'it',
    cards: [
      { id: 'k-ruanjian', front: '软件', back: 'ソフトウェア', reading: 'ruǎnjiàn', tags: ['daily'] },
      { id: 'k-shouji', front: '手机', back: 'スマートフォン', reading: 'shǒujī', tags: ['daily'] },
      { id: 'k-wangluo', front: '网络', back: 'ネットワーク', reading: 'wǎngluò', tags: ['daily'] },
      { id: 'k-mima', front: '密码', back: 'パスワード', reading: 'mìmǎ', tags: ['daily'] },
      { id: 'k-zhanghao', front: '账号', back: 'アカウント', reading: 'zhànghào', tags: ['daily'] },
      { id: 'k-xiazai', front: '下载', back: 'ダウンロード', reading: 'xiàzài', tags: ['daily'] },
      { id: 'k-shangchuan', front: '上传', back: 'アップロード', reading: 'shàngchuán', tags: ['daily'] },
      { id: 'k-shuju', front: '数据', back: 'データ', reading: 'shùjù', tags: ['daily'] },
      { id: 'k-fuwuqi', front: '服务器', back: 'サーバー', reading: 'fúwùqì', seg: '服务 器', tags: ['daily'] },
      { id: 'k-denglu', front: '登录', back: 'ログイン', reading: 'dēnglù', tags: ['daily'] },
      { id: 'k-mimacuole', front: '密码错了', back: 'パスワードが違います', reading: 'mìmǎ cuò le', seg: '密码 错 了', example: true, tags: ['daily'] },
      { id: 'k-wangluobuhao', front: '网络不好', back: 'ネットの調子が悪いです', reading: 'wǎngluò bù hǎo', seg: '网络 不 好', example: true, tags: ['daily'] },
    ],
  },
  {
    id: 'p-anime',
    title: 'アニメのことば',
    subtitle: '好きな作品を語る',
    icon: '🎬',
    domain: 'anime',
    cards: [
      { id: 'k-donghua', front: '动画', back: 'アニメ', reading: 'dònghuà', tags: ['favorite'] },
      { id: 'k-manhua', front: '漫画', back: 'マンガ', reading: 'mànhuà', tags: ['favorite'] },
      { id: 'k-shengyou', front: '声优', back: '声優', reading: 'shēngyōu', tags: ['favorite'] },
      { id: 'k-juese', front: '角色', back: 'キャラクター', reading: 'juésè', tags: ['favorite'] },
      { id: 'k-zhujue', front: '主角', back: '主人公', reading: 'zhǔjué', tags: ['favorite'] },
      { id: 'k-juqing', front: '剧情', back: 'ストーリー', reading: 'jùqíng', tags: ['favorite'] },
      { id: 'k-zimu', front: '字幕', back: '字幕', reading: 'zìmù', tags: ['favorite'] },
      { id: 'k-peiyin', front: '配音', back: '吹き替え', reading: 'pèiyīn', tags: ['favorite'] },
      { id: 'k-diyiji', front: '第一集', back: '第1話', reading: 'dì yī jí', seg: '第 一 集', tags: ['favorite'] },
      { id: 'k-gengxin', front: '更新', back: '更新・新エピソード公開', reading: 'gēngxīn', tags: ['favorite'] },
      { id: 'k-woxihuanzhegejuese', front: '我喜欢这个角色', back: 'このキャラクターが好きです', reading: 'wǒ xǐhuan zhège juésè', seg: '我 喜欢 这个 角色', example: true, tags: ['favorite'] },
      { id: 'k-nikanshenmedonghua', front: '你看什么动画', back: '何のアニメを見ていますか', reading: 'nǐ kàn shénme dònghuà', seg: '你 看 什么 动画', example: true, tags: ['favorite'] },
    ],
  },
];

const EN_PACKS: readonly RawUnit[] = [
  {
    id: 'p-rail',
    title: '鉄道のことば',
    subtitle: '駅と乗り換え',
    icon: '🚄',
    domain: 'rail',
    cards: [
      { id: 'k-train', front: 'a train', back: '列車', reading: 'ア トレイン', tags: ['travel'] },
      { id: 'k-platform', front: 'the platform', back: 'ホーム', reading: 'ザ プラットフォーム', tags: ['travel'] },
      { id: 'k-gate', front: 'the ticket gate', back: '改札口', reading: 'ザ チケット ゲート', tags: ['travel'] },
      { id: 'k-transfer', front: 'to transfer', back: '乗り換える', reading: 'トゥ トランスファー', tags: ['travel'] },
      { id: 'k-lasttrain', front: 'the last train', back: '終電', reading: 'ザ ラスト トレイン', tags: ['travel'] },
      { id: 'k-express', front: 'a limited express', back: '特急', reading: 'ア リミテッド エクスプレス', tags: ['travel'] },
      { id: 'k-timetable', front: 'the timetable', back: '時刻表', reading: 'ザ タイムテーブル', tags: ['travel'] },
      { id: 'k-delay', front: 'a delay', back: '遅延', reading: 'ア ディレイ', tags: ['travel'] },
      { id: 'k-roundtrip', front: 'a round trip', back: '往復', reading: 'ア ラウンド トリップ', tags: ['travel'] },
      { id: 'k-reserved', front: 'a reserved seat', back: '指定席', reading: 'ア リザーブド シート', tags: ['travel'] },
      { id: 'k-whichplatform', front: 'Which platform?', back: '何番ホームですか', reading: 'ウィッチ プラットフォーム', example: true, tags: ['travel'] },
      { id: 'k-missedtrain', front: 'I missed the train', back: '電車に乗り遅れました', reading: 'アイ ミスト ザ トレイン', example: true, tags: ['travel'] },
    ],
  },
  {
    id: 'p-it',
    title: 'ITのことば',
    subtitle: '仕事でそのまま使う',
    icon: '💻',
    domain: 'it',
    cards: [
      { id: 'k-software', front: 'software', back: 'ソフトウェア', reading: 'ソフトウェア', tags: ['daily'] },
      { id: 'k-password', front: 'a password', back: 'パスワード', reading: 'ア パスワード', tags: ['daily'] },
      { id: 'k-account', front: 'an account', back: 'アカウント', reading: 'アン アカウント', tags: ['daily'] },
      { id: 'k-download', front: 'to download', back: 'ダウンロードする', reading: 'トゥ ダウンロード', tags: ['daily'] },
      { id: 'k-upload', front: 'to upload', back: 'アップロードする', reading: 'トゥ アップロード', tags: ['daily'] },
      { id: 'k-server', front: 'the server', back: 'サーバー', reading: 'ザ サーバー', tags: ['daily'] },
      { id: 'k-bug', front: 'a bug', back: '不具合', reading: 'ア バグ', tags: ['daily'] },
      { id: 'k-login', front: 'to log in', back: 'ログインする', reading: 'トゥ ログ イン', tags: ['daily'] },
      { id: 'k-network', front: 'the network', back: 'ネットワーク', reading: 'ザ ネットワーク', tags: ['daily'] },
      { id: 'k-data', front: 'data', back: 'データ', reading: 'データ', tags: ['daily'] },
      { id: 'k-forgotpassword', front: 'I forgot my password', back: 'パスワードを忘れました', reading: 'アイ フォーゴット マイ パスワード', example: true, tags: ['daily'] },
      { id: 'k-wifiworking', front: 'Is the wifi working?', back: 'Wi-Fi は使えますか', reading: 'イズ ザ ワイファイ ワーキング', example: true, tags: ['daily'] },
    ],
  },
  {
    id: 'p-anime',
    title: 'アニメのことば',
    subtitle: '好きな作品を語る',
    icon: '🎬',
    domain: 'anime',
    cards: [
      { id: 'k-anime', front: 'anime', back: 'アニメ', reading: 'アニメ', tags: ['favorite'] },
      { id: 'k-manga', front: 'a manga', back: 'マンガ', reading: 'ア マンガ', tags: ['favorite'] },
      { id: 'k-voiceactor', front: 'a voice actor', back: '声優', reading: 'ア ボイス アクター', tags: ['favorite'] },
      { id: 'k-maincharacter', front: 'the main character', back: '主人公', reading: 'ザ メイン キャラクター', tags: ['favorite'] },
      { id: 'k-episode', front: 'an episode', back: '1話', reading: 'アン エピソード', tags: ['favorite'] },
      { id: 'k-subtitles', front: 'subtitles', back: '字幕', reading: 'サブタイトルズ', tags: ['favorite'] },
      { id: 'k-dubbed', front: 'dubbed', back: '吹き替えの', reading: 'ダブド', tags: ['favorite'] },
      { id: 'k-opening', front: 'the opening song', back: 'オープニング曲', reading: 'ジ オープニング ソング', tags: ['favorite'] },
      { id: 'k-season', front: 'a season', back: 'シーズン', reading: 'ア シーズン', tags: ['favorite'] },
      { id: 'k-plot', front: 'the plot', back: 'ストーリー', reading: 'ザ プロット', tags: ['favorite'] },
      { id: 'k-whatwatching', front: 'What are you watching?', back: '何を見ていますか', reading: 'ワット アー ユー ウォッチング', example: true, tags: ['favorite'] },
      { id: 'k-greatepisode', front: 'This episode was great', back: 'この話、最高だった', reading: 'ジス エピソード ワズ グレイト', example: true, tags: ['favorite'] },
    ],
  },
];

export const ZH_PACK_DECK = buildDeck('zh', 'han', ZH_PACKS, 'pack');
export const EN_PACK_DECK = buildDeck('en', 'latin', EN_PACKS, 'pack');

const BY_ID: ReadonlyMap<string, Domain> = new Map(DOMAINS.map((d) => [d.id, d]));

export function domainOf(id: string | null | undefined): Domain | undefined {
  return id ? BY_ID.get(id) : undefined;
}
