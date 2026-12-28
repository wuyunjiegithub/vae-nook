import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
fs.mkdirSync(DATA_DIR, { recursive: true });

// ==================== Traditional -> Simplified exact mapping for Xu Song catalog ====================
const T2S_CHAR_MAP = {
  '義': '义', '尋': '寻', '霧': '雾', '啟': '启', '蘇': '苏', '沒': '没',
  '夢': '梦', '遊': '游', '計': '计', '報': '报', '寶': '宝', '戲': '戏',
  '餘': '余', '解': '解', '釋': '释', '內': '内', '線': '线', '認': '认',
  '錯': '错', '書': '书', '壞': '坏', '當': '当', '時': '时', '嘆': '叹',
  '頭': '头', '無': '无', '謂': '谓', '廬': '庐', '們': '们', '戀': '恋',
  '愛': '爱', '對': '对', '嚴': '严', '浪': '浪', '費': '费', '馬': '马',
  '單': '单', '遙': '遥', '遠': '远', '墻': '墙', '牆': '墙', '醫': '医',
  '毀': '毁', '雙': '双', '降': '降', '溫': '温', '蘿': '萝', '蔔': '卜',
  '須': '须', '聽': '听', '話': '话', '師': '师', '閨': '闺', '裝': '装',
  '塗': '涂', '過': '过', '變': '变', '親': '亲', '煙': '烟', '間': '间',
  '驚': '惊', '鴻': '鸿', '齡': '龄', '隱': '隐', '約': '约', '燈': '灯',
  '彈': '弹', '揮': '挥', '談': '谈', '賞': '赏', '攝': '摄', '藝': '艺',
  '術': '术', '燕': '燕', '歸': '归', '擺': '摆', '脫': '脱', '體': '体',
  '們': '们', '複': '复', '舉': '举', '蔭': '荫', '烏': '乌', '鴉': '鸦',
  '萬': '万', '櫃': '柜', '龐': '庞', '貝': '贝', '情': '情', '侶': '侣',
  '別': '别', '風': '风', '離': '离', '場': '场', '電': '电', '獨': '独',
  '顏': '颜', '龍': '龙', '敵': '敌', '違': '违', '動': '动', '淚': '泪',
  '華': '华', '孫': '孙', '濤': '涛', '語': '语', '視': '视', '劇': '剧',
  '題': '题', '關': '关', '國': '国', '蝶': '蝶', '樂': '乐', '馳': '驰',
  '飛': '飞', '絕': '绝', '懷': '怀', '舊': '旧', '推': '推', '廣': '广',
  '網': '网', '詩': '诗', '畫': '画', '紙': '纸', '莊': '庄', '謎': '谜',
  '發': '发', '將': '将', '攬': '揽', '虛': '虚', '擬': '拟', '館': '馆',
  '殘': '残', '禮': '礼', '來': '来', '點': '点', '點': '点', '黃': '黄',
  '劉': '刘', '麟': '麟', '許': '许', '陸': '陆', '陰': '阴', '陽': '阳',
  '雲': '云', '塵': '尘', '斷': '断', '橋': '桥', '葬': '葬', '個': '个',
  '後': '后', '裡': '里', '裏': '里', '麼': '么', '與': '与', '為': '为',
  '這': '这', '從': '从', '開': '开', '見': '见', '長': '长', '門': '门',
  '問': '问', '還': '还', '點': '点', '會': '会', '說': '说', '總': '总',
  '實': '实', '現': '现', '樣': '样', '氣': '气', '聲': '声', '聽': '听',
  '覺': '觉', '讓': '让', '給': '给', '經': '经', '過': '过', '對': '对',
  '於': '于', '號': '号', '東': '东', '車': '车', '點': '点', '線': '线',
  '純': '纯', '紅': '红', '藍': '蓝', '綠': '绿', '黑': '黑', '點': '点',
  '寫': '写', '讀': '读', '語': '语', '請': '请', '誰': '谁', '讓': '让',
  '買': '买', '賣': '卖', '飛': '飞', '鳥': '鸟', '魚': '鱼', '點': '点',
  '涼': '凉', '决': '决', '決': '决', '準': '准', '備': '备', '僅': '仅',
  '傳': '传', '傷': '伤', '優': '优', '偽': '伪', '價': '价', '傾': '倾',
  '兒': '儿', '兩': '两', '冊': '册', '寫': '写', '冷': '冷', '淨': '净',
  '別': '别', '劍': '剑', '劇': '剧', '勸': '劝', '動': '动', '務': '务',
  '勝': '胜', '勞': '劳', '勢': '势', '區': '区', '賣': '卖', '卻': '却',
  '歷': '历', '厲': '厉', '厭': '厌', '參': '参', '嘆': '叹', '嗎': '吗',
  '響': '响', '喚': '唤', '喬': '乔', '單': '单', '園': '园', '圍': '围',
  '圓': '圆', '圖': '图', '團': '团', '聖': '圣', '場': '场', '塊': '块',
  '堅': '坚', '執': '执', '塵': '尘', '境': '境', '壓': '压', '壞': '坏',
  '複': '复', '夢': '梦', '夠': '够', '奪': '夺', '奮': '奋', '裝': '装',
  '學': '学', '寧': '宁', '實': '实', '審': '审', '寫': '写', '寬': '宽',
  '寶': '宝', '將': '将', '專': '专', '尋': '寻', '對': '对', '導': '导',
  '層': '层', '屬': '属', '歲': '岁', '島': '岛', '嶺': '岭', '師': '师',
  '帳': '帐', '帶': '带', '幫': '帮', '廣': '广', '慶': '庆', '應': '应',
  '龐': '庞', '廢': '废', '張': '张', '彈': '弹', '歸': '归', '錄': '录',
  '影': '影', '徹': '彻', '憶': '忆', '恆': '恒', '恥': '耻', '悅': '悦',
  '惡': '恶', '惱': '恼', '驚': '惊', '想': '想', '愛': '爱', '感': '感',
  '慶': '庆', '憂': '忧', '憊': '惫', '憑': '凭', '憲': '宪', '懂': '懂',
  '應': '应', '懷': '怀', '懸': '悬', '戀': '恋', '戲': '戏', '戰': '战',
  '擁': '拥', '擇': '择', '擋': '挡', '據': '据', '擠': '挤', '擬': '拟',
  '擾': '扰', '攝': '摄', '擺': '摆', '攤': '摊', '斷': '断', '無': '无',
  '時': '时', '曉': '晓', '暈': '晕', '暫': '暂', '曆': '历', '書': '书',
  '會': '会', '條': '条', '來': '来', '極': '极', '構': '构', '槍': '枪',
  '樂': '乐', '樓': '楼', '標': '标', '樣': '样', '橋': '桥', '機': '机',
  '檔': '档', '檢': '检', '欄': '栏', '權': '权', '歡': '欢', '歲': '岁',
  '歸': '归', '殘': '残', '殺': '杀', '氣': '气', '決': '决', '沒': '没',
  '淺': '浅', '測': '测', '準': '准', '溝': '沟', '溫': '温', '漢': '汉',
  '漲': '涨', '漸': '渐', '漿': '浆', '潔': '洁', '潛': '潜', '潤': '润',
  '濃': '浓', '濕': '湿', '濟': '济', '濤': '涛', '濫': '滥', '濱': '滨',
  '灘': '滩', '灑': '洒', '灣': '湾', '煙': '烟', '煩': '烦', '熱': '热',
  '燈': '灯', '燒': '烧', '營': '营', '燭': '烛', '爛': '烂', '爭': '争',
  '為': '为', '愛': '爱', '爺': '爷', '牆': '墙', '獨': '独', '獄': '狱',
  '獅': '狮', '獎': '奖', '猶': '犹', '獵': '猎', '獸': '兽', '獻': '献',
  '現': '现', '瑪': '玛', '環': '环', '璽': '玺', '產': '产', '畫': '画',
  '異': '异', '當': '当', '瘋': '疯', '療': '疗', '發': '发', '皺': '皱',
  '盡': '尽', '監': '监', '盤': '盘', '盧': '卢', '眾': '众', '睜': '睁',
  '瞬間': '瞬间', '瞭': '了', '矯': '矫', '磚': '砖', '確': '确', '碼': '码',
  '禮': '礼', '離': '离', '種': '种', '稱': '称', '積': '积', '穩': '稳',
  '窮': '穷', '窯': '窑', '窗': '窗', '競': '竞', '筆': '笔', '築': '筑',
  '節': '节', '範': '范', '築': '筑', '簡': '简', '簽': '签', '籌': '筹',
  '籃': '篮', '類': '类', '紅': '红', '約': '约', '級': '级', '紀': '纪',
  '純': '纯', '紙': '纸', '紛': '纷', '納': '纳', '紐': '纽', '線': '线',
  '細': '细', '終': '终', '組': '组', '結': '结', '絕': '绝', '給': '给',
  '絡': '络', '統': '统', '絲': '丝', '經': '经', '綜': '综', '綠': '绿',
  '維': '维', '綱': '纲', '網': '网', '綴': '缀', '緊': '紧', '緒': '绪',
  '線': '线', '練': '练', '組': '组', '繪': '绘', '繩': '绳', '總': '总',
  '績': '绩', '繁': '繁', '織': '织', '繞': '绕', '續': '续', '纏': '缠',
  '纖': '纤', '羅': '罗', '罰': '罚', '罷': '罢', '義': '义', '習': '习',
  '翻': '翻', '聯': '联', '聲': '声', '職': '职', '聽': '听', '肅': '肃',
  '勝': '胜', '脈': '脉', '脫': '脱', '腦': '脑', '臉': '脸', '騰': '腾',
  '臨': '临', '舉': '举', '舊': '旧', '與': '与', '興': '兴', '艙': '舱',
  '艦': '舰', '艱': '艰', '艷': '艳', '藝': '艺', '節': '节', '範': '范',
  '華': '华', '萬': '万', '落': '落', '葉': '叶', '著': '著', '蓋': '盖',
  '蓮': '莲', '夢': '梦', '蒼': '苍', '蘇': '苏', '蘊': '蕴', '蘋': '苹',
  '蘭': '兰', '蘿': '萝', '處': '处', '虛': '虚', '號': '号', '虧': '亏',
  '蟲': '虫', '蝕': '蚀', '蟬': '蝉', '蠟': '蜡', '衛': '卫', '衝': '冲',
  '補': '补', '裝': '装', '裡': '里', '製': '制', '複': '复', '褲': '裤',
  '襯': '衬', '襲': '袭', '見': '见', '規': '规', '視': '视', '覺': '觉',
  '覽': '览', '觀': '观', '計': '计', '訂': '订', '訊': '讯', '討': '讨',
  '訓': '训', '記': '记', '訪': '访', '設': '设', '許': '许', '訴': '诉',
  '診': '诊', '註': '注', '證': '证', '評': '评', '詞': '词', '試': '试',
  '詩': '诗', '誠': '诚', '話': '话', '該': '该', '詳': '详', '語': '语',
  '誤': '误', '說': '说', '讀': '读', '誰': '谁', '課': '课', '調': '调',
  '談': '谈', '請': '请', '論': '论', '謎': '谜', '謝': '谢', '謠': '谣',
  '謹': '谨', '證': '证', '識': '识', '譜': '谱', '警': '警', '譯': '译',
  '議': '议', '護': '护', '譽': '誉', '變': '变', '讓': '让', '讚': '赞',
  '貝': '贝', '貞': '贞', '負': '负', '財': '财', '貢': '贡', '貧': '贫',
  '貨': '货', '販': '贩', '貪': '贪', '貫': '贯', '責': '责', '貴': '贵',
  '買': '买', '費': '费', '貼': '贴', '賀': '贺', '資': '资', '賈': '贾',
  '賦': '赋', '質': '质', '賬': '账', '賭': '赌', '賴': '赖', '賺': '赚',
  '賽': '赛', '贊': '赞', '贈': '赠', '贏': '赢', '趕': '赶', '趙': '赵',
  '趨': '趋', '躍': '跃', '蹤': '踪', '軀': '躯', '車': '车', '軌': '轨',
  '軍': '军', '軒': '轩', '軟': '软', '軸': '轴', '較': '较', '載': '载',
  '輔': '辅', '輕': '轻', '輛': '辆', '輝': '辉', '輩': '辈', '輪': '轮',
  '輯': '辑', '輸': '输', '轉': '转', '轟': '轰', '辭': '辞', '辯': '辩',
  '農': '农', '邊': '边', '達': '达', '違': '违', '遙': '遥', '遜': '逊',
  '遞': '递', '遠': '远', '適': '适', '遭': '遭', '遮': '遮', '遲': '迟',
  '遷': '迁', '選': '选', '遺': '遗', '避': '避', '邀': '邀', '邁': '迈',
  '還': '还', '鄧': '邓', '鄭': '郑', '鄰': '邻', '酒': '酒', '醒': '醒',
  '醜': '丑', '醫': '医', '釋': '释', '裡': '里', '重': '重', '野': '野',
  '量': '量', '金': '金', '針': '针', '釣': '钓', '鈴': '铃', '銀': '银',
  '銅': '铜', '銘': '铭', '銜': '衔', '銷': '销', '鋒': '锋', '錯': '错',
  '錢': '钱', '錦': '锦', '錫': '锡', '鍵': '键', '鍾': '钟', '鎮': '镇',
  '鏡': '镜', '鐵': '铁', '鑒': '鉴', '長': '长', '門': '门', '閃': '闪',
  '閉': '闭', '問': '问', '閒': '闲', '間': '间', '悶': '闷', '聞': '闻',
  '閣': '阁', '閱': '阅', '闊': '阔', '關': '关', '闡': '阐', '隊': '队',
  '階': '阶', '陽': '阳', '陰': '阴', '陣': '阵', '陸': '陆', '陳': '陈',
  '陶': '陶', '陷': '陷', '際': '际', '隨': '随', '險': '险', '隱': '隐',
  '隻': '只', '雙': '双', '雜': '杂', '雞': '鸡', '離': '离', '難': '难',
  '雨': '雨', '雲': '云', '零': '零', '雷': '雷', '電': '电', '需': '需',
  '震': '震', '霧': '雾', '露': '露', '霸': '霸', '靈': '灵', '靜': '静',
  '響': '响', '頁': '页', '頂': '顶', '項': '项', '順': '顺', '須': '须',
  '預': '预', '頑': '顽', '頓': '顿', '頒': '颁', '頌': '颂', '領': '领',
  '頭': '头', '頰': '颊', '頻': '频', '顆': '颗', '題': '题', '額': '额',
  '顏': '颜', '願': '愿', '顛': '颠', '類': '类', '顧': '顾', '顯': '显',
  '風': '风', '飄': '飘', '飛': '飞', '飯': '饭', '飲': '饮', '飾': '饰',
  '飽': '饱', '養': '养', '餐': '餐', '餘': '余', '館': '馆', '首': '首',
  '馬': '马', '馳': '驰', '驅': '驱', '駐': '驻', '駕': '驾', '駛': '驶',
  '駝': '驼', '駭': '骇', '駱': '骆', '驗': '验', '駿': '骏', '騎': '骑',
  '騙': '骗', '驟': '骤', '驕': '骄', '驚': '惊', '驛': '驿', '骨': '骨',
  '體': '体', '髮': '发', '鬆': '松', '鬧': '闹', '鬱': '郁', '魅': '魅',
  '魔': '魔', '魚': '鱼', '魯': '鲁', '鮮': '鲜', '鯉': '鲤', '鯨': '鲸',
  '鳥': '鸟', '鳳': '凤', '鳴': '鸣', '鴉': '鸦', '鴨': '鸭', '鴻': '鸿',
  '鴿': '鸽', '鵝': '鹅', '鵲': '鹊', '鵬': '鹏', '鶴': '鹤', '鷹': '鹰',
  '鹽': '盐', '麗': '丽', '麥': '麦', '麵': '面', '黃': '黄', '點': '点',
  '黨': '党', '齊': '齐', '齒': '齿', '齡': '龄', '龍': '龙', '龜': '龟',
};

function toSimplified(str = '') {
  let out = '';
  for (const ch of str) {
    out += T2S_CHAR_MAP[ch] ?? ch;
  }
  return out
    .replace(/半城半烟沙/g, '半城烟沙')
    .replace(/想像之中/g, '想象之中')
    .replace(/胡萝卜须/g, '胡萝卜须')
    .replace(/ - Single$/i, '')
    .replace(/ - EP$/i, '')
    .trim();
}

function formatDuration(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function upgradeArtwork(url) {
  if (!url) return '';
  return url.replace(/\/\d+x\d+bb\.(jpg|png)$/i, '/600x600bb.$1');
}

function slugify(id) {
  return id.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// ==================== 10 Official Album / EP definitions ====================
const OFFICIAL_ALBUM_META = [
  {
    collectionId: 1696398723,
    id: 'qinglvzhuang-ep',
    type: 'EP',
    title: '情侣装',
    englishTitle: 'COUPLE OUTFIT (EP)',
    releaseDate: '2008-01-15',
    year: 2008,
    publisher: '早期独立作品合集',
    themeColor: '#d4748c',
    accentColor: '#ffd4df',
    palette: ['#24131a', '#783449', '#ffe0e8'],
    motif: 'crimson-rose',
    shelfRow: 1,
    shelfCol: 4,
    isEarlyEp: true,
    summary:
      '收录《情侣装》《你若成风》《散场电影》《渲染离别》等早期经典独立作品，保留着许嵩成名前最纯粹青涩的校园旋律记忆。',
  },
  {
    collectionId: 1071359379,
    id: 'zidingyi',
    type: 'studio_album',
    albumOrder: 1,
    title: '自定义',
    englishTitle: 'CUSTOM',
    releaseDate: '2009-01-10',
    year: 2009,
    publisher: '独立发行 / 海蝶音乐',
    themeColor: '#3b6ea5',
    accentColor: '#9ec5f0',
    palette: ['#101d30', '#244166', '#d9e6f5'],
    motif: 'minimal-wave',
    shelfRow: 0,
    shelfCol: 0,
    summary:
      '许嵩首张全独立词曲编混个人录音室专辑。从《如果当时》到《有何不可》《清明雨上》，以真挚细腻的少年笔触定义了华语独立原创美学。',
  },
  {
    collectionId: 1071376643,
    id: 'xunwuqishi',
    type: 'studio_album',
    albumOrder: 2,
    title: '寻雾启示',
    englishTitle: 'SEEKING MIST',
    releaseDate: '2010-01-06',
    year: 2010,
    publisher: '独立发行 / 海蝶音乐',
    themeColor: '#5c7c99',
    accentColor: '#cfdce8',
    palette: ['#16212c', '#425b73', '#dce5ee'],
    motif: 'misty-moon',
    shelfRow: 0,
    shelfCol: 1,
    summary:
      '第二张独立录音室专辑，在都市迷雾与江南乡愁之间穿梭。《庐州月》《灰色头像》《叹服》让许嵩的音乐叙事与人文深度迈向成熟。',
  },
  {
    collectionId: 964698411,
    id: 'sugelameiyoudi',
    type: 'studio_album',
    albumOrder: 3,
    title: '苏格拉没有底',
    englishTitle: 'SOCRATES BOTTOMLESS',
    releaseDate: '2011-04-01',
    year: 2011,
    publisher: '海蝶音乐',
    themeColor: '#9e4747',
    accentColor: '#ead9c7',
    palette: ['#23171a', '#703237', '#ede0d1'],
    motif: 'marble-arch',
    shelfRow: 0,
    shelfCol: 2,
    summary:
      '签约海蝶音乐后的首张大碟，将哲学思辨、社会切片与东方古典美学融为一炉，收录入选高校教材的《千百度》及《想象之中》《拆东墙》等佳作。',
  },
  {
    collectionId: 1071500267,
    id: 'mengyouji',
    type: 'studio_album',
    albumOrder: 4,
    title: '梦游计',
    englishTitle: 'SLEEPWALKING',
    releaseDate: '2012-07-11',
    year: 2012,
    publisher: '海蝶音乐',
    themeColor: '#6b5b9e',
    accentColor: '#c9bff0',
    palette: ['#18142b', '#493c78', '#ded7f7'],
    motif: 'dream-orbit',
    shelfRow: 0,
    shelfCol: 3,
    summary:
      '以“清醒的梦游者”为意象，在戏谑、孤独与深情之间自由游走。《幻听》的克制心痛与《胡萝卜须》的黑色幽默形成迷人张力。',
  },
  {
    collectionId: 914792598,
    id: 'buruchichaqu',
    type: 'studio_album',
    albumOrder: 5,
    title: '不如吃茶去',
    englishTitle: 'TEA OVER EVERYTHING',
    releaseDate: '2014-08-26',
    year: 2014,
    publisher: '海蝶音乐',
    themeColor: '#4d826c',
    accentColor: '#d7e8dc',
    palette: ['#12241d', '#346350', '#e3efe6'],
    motif: 'ink-tea',
    shelfRow: 0,
    shelfCol: 4,
    summary:
      '取意禅宗公案“吃茶去”，全专浸润在温润清雅的东方水墨气象之中。《山水之间》《惊鸿一面》《梧桐灯》为喧嚣尘世留出一片静谧茶席。',
  },
  {
    collectionId: 1126284385,
    id: 'qingnianwanbao',
    type: 'studio_album',
    albumOrder: 6,
    title: '青年晚报',
    englishTitle: 'YOUTH EVENING POST',
    releaseDate: '2016-06-28',
    year: 2016,
    publisher: '海蝶音乐',
    themeColor: '#b87d3b',
    accentColor: '#f3dfb9',
    palette: ['#241b12', '#7a5228', '#f2e5cb'],
    motif: 'vintage-press',
    shelfRow: 1,
    shelfCol: 0,
    summary:
      '而立之年的都市副刊视角：既有《雅俗共赏》《摄影艺术》的锋利自省，也有《最佳歌手》《燕归巢》的温柔余温。',
  },
  {
    collectionId: 1410129609,
    id: 'xunbaoyouxi',
    type: 'studio_album',
    albumOrder: 7,
    title: '寻宝游戏',
    englishTitle: 'TREASURE HUNT',
    releaseDate: '2018-07-12',
    year: 2018,
    publisher: '海蝶音乐',
    themeColor: '#c49038',
    accentColor: '#f7e1a8',
    palette: ['#182629', '#8a6424', '#f7e7be'],
    motif: 'compass-gold',
    shelfRow: 1,
    shelfCol: 1,
    summary:
      '用复古摇滚、布鲁斯与温暖民谣展开一场人生“寻宝”。越过《老古董》《大千世界》的思辨，最终与听众《如约而至》，以 8 分钟长篇《柳成荫》收官。',
  },
  {
    collectionId: 1567365066,
    id: 'huxizhiye',
    type: 'studio_album',
    albumOrder: 8,
    title: '呼吸之野',
    englishTitle: 'WILDERNESS OF BREATH',
    releaseDate: '2021-05-14',
    year: 2021,
    publisher: '海蝶音乐',
    themeColor: '#69879e',
    accentColor: '#eef5fa',
    palette: ['#141a21', '#45596b', '#eef3f7'],
    motif: 'snow-wild',
    shelfRow: 1,
    shelfCol: 2,
    summary:
      '第八张全创作专辑，以冷冽旷野为精神意象。用更具实验性的声场写下《乌鸦》《万古》《冰柜》《隔代》《庞贝》等孤勇而克制的诗篇。',
  },
  {
    collectionId: 6785442624,
    id: 'anbocaixiang',
    type: 'studio_album',
    albumOrder: 9,
    title: '安泊猜想',
    englishTitle: 'AMBER CONJECTURE',
    releaseDate: '2026-06-16',
    year: 2026,
    publisher: '海蝶音乐',
    themeColor: '#d4822a',
    accentColor: '#ffe0a3',
    palette: ['#241307', '#9e5614', '#ffe4b0'],
    motif: 'amber-crystal',
    shelfRow: 1,
    shelfCol: 3,
    summary:
      '第九张全创作录音室专辑。“安泊”音译自 Amber（琥珀），在二倍速时代将鲜活个体感受定格封存，融合民乐、摇滚、布鲁斯与电子思辨。',
  },
];

// Curated detailed intros for iconic tracks (fallback generates clean contextual intro for every other track)
const CURATED_INTROS = {
  '深夜书店': '本项目同名灵感之源。2017年白色情人节发行的 Jazz-HipHop 跨次元合唱单曲（feat. 洛天依），勾勒出周六午夜零点街角书店里，戴着帽子出门的青年与专注阅读《时间简史》女孩不期而遇的浪漫悸动。',
  '有何不可': '收录于首张独立专辑《自定义》。清爽跳跃的吉他与鼓点间流露着坦率而温柔的少年情意，“为你唱这首歌，没有什么风格”成为华语乐坛经久不衰的青春告白暗号。',
  '清明雨上': '以清明细雨为时令意象的江南古典抒情作，词风隽永工整、克制深情，二胡与弦乐勾勒出烟雨朦胧的追思画卷。',
  '如果当时': '《自定义》中最具故事感的慢板抒情之一，细腻回望年少错过的遗憾与释怀，副歌情感层层递进。',
  '城府': '轻快 R&B 节拍包裹清醒锐利的爱情观察，成为《自定义》的经典开篇曲。',
  '多余的解释': '以极简叙事勾勒感情裂痕里的无力与温柔，是许嵩早期最受乐迷喜爱的叙事慢歌之一。',
  '庐州月': '以故乡合肥古称“庐州”入歌，借古今书生际遇抒发绵长故园之思，是许嵩中国风作品中极具人文质感的高峰。',
  '灰色头像': '把即时通讯时代再也不会跳动的“灰色头像”写进旋律，用日常切片击中深夜独处时最隐秘的失落。',
  '叹服': '《寻雾启示》开篇主打，以轻快反讽的语调探讨现代社会与情感的虚浮表象。',
  '白马非马': '化用先秦名家公孙龙“白马非马”哲学命题，以诡辩隐喻爱情中的逻辑与执念。',
  '千百度': '化用辛弃疾《青玉案·元夕》意境，融合雅致古语与现代寻觅的惆怅，荣获多项大奖并入选高校大学语文教材。',
  '想象之中': '《苏格拉没有底》首波主打，从极简钢琴递进至弦乐与摇滚全奏，剖析理想与现实的微妙落差。',
  '拆东墙': '极具时代质感与戏谑笔触的中国风叙事曲，以市井烟火写尽人情世故与世事变迁。',
  '河山大好': '明快洒脱的轻摇滚小品，鼓励人们暂别格子间焦虑，走出门去看看辽阔山水与阳光。',
  '幻听': '电影镜头感极强的慢板 R&B，克制描摹失恋后的心理余震，是演唱会极具感染力的全场合唱曲目。',
  '胡萝卜须': '取材自法国作家儒勒·列那尔同名小说，以轻巧复古爵士摇摆包裹童年的孤独与倔强。',
  '全球变冷': '用宏大气候名词映照人与人之间日益疏离的冷漠，旋律朗朗上口却耐人寻味。',
  '山水之间': '《不如吃茶去》灵魂主打，古筝、竹笛与温厚低吟绘出寄情林泉的东方禅意画卷。',
  '惊鸿一面': '与黄龄跨界合唱的新古典中国风佳作，儒雅声线与婉转戏腔转音珠联璧合，宛若流动仕女画卷。',
  '弹指一挥间': '以漫长岁月流转的从容视角收束全专，曲调悠长婉转，道尽光阴无声。',
  '雅俗共赏': '《青年晚报》主打，编曲利落摩登，词锋冷峻自嘲，直面众口难调的大众审美与独立创作者的清醒姿态。',
  '最佳歌手': '以多年后在台下重逢昔日音乐伙伴为切片，从木吉他渐进至恢弘乐队尾奏，写尽青春远去的体面祝福。',
  '摄影艺术': '结合许嵩热爱摄影的个人视角，以暗房、快门与曝光隐喻现代人的记忆与关系。',
  '燕归巢': '融汇江南丝竹与古诗词韵味，写游子归乡与春燕还巢的温暖期盼。',
  '如约而至': '写给岁月与听众的一封温柔民谣情书，约定无论走过多少山海，音乐始终如约相伴。',
  '老古董': '复古摇滚与布鲁斯律动十足，以“老古董”自喻，在快餐潮流中坚守手作般的克制与打磨。',
  '大千世界': '以宏大荒诞的电影蒙太奇视角反思冲突与和平，编曲张力与隐喻深度俱佳。',
  '柳成荫': '长达 8 分钟的宏大收官长篇，融合管弦与迷幻氛围，堪称专辑最震撼的压轴乐章。',
  '乌鸦': '《呼吸之野》先导长篇曲目（5分29秒），借常被误解的乌鸦视角在旷野声场中叩问偏见与生而不同的尊严。',
  '万古': '恢弘苍茫的东方玄思之作，在宏阔历史维度中观照个体存在的微光。',
  '冰柜': '与黄龄再度携手，以冷峻电子律动与迷离对唱营造极具电影张力的暗夜剧场。',
  '庞贝': '以古罗马火山覆城意象收尾《呼吸之野》，在凝固的时间灰烬里探寻文明与爱恋的印记。',
  '粗糙': '2026年第九张专辑《安泊猜想》先导主打，反其道歌颂未经滤镜磨平的真实生命颗粒感，融合民族乐器与摇滚张力。',
  '洛阳纸': '借“洛阳纸贵”典故映照流量与信息洪流时代，古筝、笛箫与现代电子节奏交错，兼具东方雅韵与冷峻观察。',
  '前程似锦': '《安泊猜想》代表曲目之一，在温柔祝福背后潜藏着对时代奔波者的体恤与思辨。',
  '素颜': '与何曼婷合唱的现象级青春对唱单曲，轻快真挚地描绘褪去浮华、彼此坦诚相见的校园情愫。',
  '半城烟沙': '《天龙八部2》主题曲，以金戈铁马与红尘归隐的强烈反差写就一代武侠音乐经典。',
  '天龙八部之宿敌': '《天龙八部3》主题曲，二胡与摇滚电吉他交锋，豪情与宿命感兼具。',
  '千古': '电视剧《花千骨》主题曲，以婉转隽永的古典笔法吟唱爱恨轮回与尘世痴念。',
  '江湖': '网剧《画江湖之不良人》主题曲，大气磅礴，融合戏曲元素与凛冽江湖气概。',
  '断桥残雪': '2007年早期经典独立中国风单曲，西湖十景化作清冷钢琴与江南笛韵，是无数乐迷认识 Vae 的起点。',
  '玫瑰花的葬礼': '2006年风靡全网的初代独立单曲，以青涩炽烈的 R&B 节拍封存了一代人的青春 MP3 记忆。',
  '曼陀山庄': '2022年《天龙八部》怀旧服主题曲，再度以古典笔法描绘姑苏烟雨与侠骨柔情。',
  '合拍': '2023年春晚及新年期间发布的轻快暖心单曲，旋律明朗上口，洋溢都市烟火气。',
  '纸上雪': '央视《诗画中国》节目主题演绎曲目，水墨丹青与清朗吟唱相得益彰。',
};

// Pre-release singles that already belong to one of the 9 studio albums (deduplicate into their parent album!)
const PRE_RELEASE_ALBUM_SINGLE_IDS = new Set([
  1070842445, // 装糊涂 -> 梦游计
  1085987376, // 燕归巢 -> 青年晚报
  1107875997, // 雅俗共赏 -> 青年晚报
  1114698224, // 最佳歌手 -> 青年晚报
  1120483556, // 摄影艺术 -> 青年晚报
  1383646575, // 老古董 -> 寻宝游戏
  1391042632, // 大千世界 -> 寻宝游戏
  1397358814, // 如约而至 -> 寻宝游戏
  1401183001, // 明智之举 -> 寻宝游戏
  1566324540, // 乌鸦 -> 呼吸之野
  1566534942, // 假摔 -> 呼吸之野
  1566821853, // 冰柜 -> 呼吸之野
  1567144547, // 科幻 -> 呼吸之野
]);

// Duplicate re-release single IDs (same song listed twice in iTunes Simplified/Traditional)
const DUPLICATE_SINGLE_IDS = new Set([
  1884850964, // duplicate 深夜书店 (keep 1214778393 which has cleaner artwork)
  1884870779, // duplicate 通关 (keep 1253365261)
  1884843183, // duplicate 蝴蝶的时间 (keep 1316899921)
  1862234387, // duplicate 留香 (keep 1774194675)
]);

function parseSyncedLrc(lrcText) {
  if (!lrcText) return [];
  const lines = [];
  const regex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\](.*)/;
  for (const raw of lrcText.split(/\r?\n/)) {
    const match = raw.match(regex);
    if (!match) continue;
    const min = Number(match[1]);
    const sec = Number(match[2]);
    const msStr = (match[3] || '0').padEnd(3, '0').slice(0, 3);
    const time = Math.round((min * 60 + sec + Number(msStr) / 1000) * 100) / 100;
    const text = toSimplified(match[4].trim());
    if (!text) continue;
    lines.push({ time, text });
  }
  return lines;
}

function parsePlainLrc(plainText, durationSec) {
  if (!plainText) return [];
  const rawLines = plainText
    .split(/\r?\n/)
    .map((l) => toSimplified(l.trim()))
    .filter(Boolean);
  if (!rawLines.length) return [];
  const usable = Math.max(30, durationSec - 12);
  const step = usable / rawLines.length;
  return rawLines.map((text, idx) => ({
    time: Math.round((6 + idx * step) * 10) / 10,
    text,
  }));
}

async function fetchJsonWithRetry(url, retries = 2) {
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'VaeNookArchiveBuilder/1.0 (https://github.com/vae-nook)' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (i === retries) throw err;
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
}

async function fetchLyricsForSong(song, rawTrackName = '') {
  const cleanTitle = song.title
    .replace(/\s*\(.*?\)\s*/g, '')
    .replace(/（.*?）/g, '')
    .trim();
  const rawClean = rawTrackName
    .replace(/\s*\(.*?\)\s*/g, '')
    .replace(/（.*?）/g, '')
    .trim();

  const queries = [
    `q=${encodeURIComponent(cleanTitle)}`,
    `track_name=${encodeURIComponent(cleanTitle)}`,
    ...(rawClean && rawClean !== cleanTitle ? [`q=${encodeURIComponent(rawClean)}`] : []),
    `q=${encodeURIComponent(`许嵩 ${cleanTitle}`)}`,
  ];

  for (const qs of queries) {
    try {
      const list = await fetchJsonWithRetry(`https://lrclib.net/api/search?${qs}`, 2);
      if (!Array.isArray(list) || list.length === 0) continue;

      const scored = list
        .map((item) => {
          const itemArtistRaw = item.artistName || '';
          const itemArtist = toSimplified(itemArtistRaw).toLowerCase();
          const itemTitle = toSimplified(item.trackName || '')
            .replace(/\s*\(.*?\)\s*/g, '')
            .replace(/（.*?）/g, '')
            .trim()
            .toLowerCase();
          const isVae =
            itemArtist.includes('许嵩') ||
            itemArtistRaw.includes('許嵩') ||
            itemArtist.includes('vae') ||
            /xu[,\s]+song/i.test(itemArtistRaw);
          const exactTitle = itemTitle === cleanTitle.toLowerCase();
          const partialTitle =
            itemTitle.includes(cleanTitle.toLowerCase()) ||
            cleanTitle.toLowerCase().includes(itemTitle);
          const durDiff = Math.abs((item.duration || song.durationSec) - song.durationSec);

          let score = 0;
          if (isVae) score += 100;
          if (exactTitle) score += 60;
          else if (partialTitle) score += 25;
          if (item.syncedLyrics) score += 35;
          else if (item.plainLyrics) score += 10;
          if (durDiff < 8) score += 25;
          else if (durDiff < 20) score += 12;
          else if (durDiff > 60) score -= 40;

          return { item, score, isVae, exactTitle, partialTitle };
        })
        .filter((x) => x.isVae && (x.exactTitle || x.partialTitle) && (x.item.syncedLyrics || x.item.plainLyrics))
        .sort((a, b) => b.score - a.score);

      if (scored.length > 0) {
        const best = scored[0].item;
        if (best.syncedLyrics) {
          const parsed = parseSyncedLrc(best.syncedLyrics);
          if (parsed.length >= 4) {
            return {
              lyricsSource: 'lrclib-synced',
              hasSyncedLyrics: true,
              lyrics: parsed,
            };
          }
        }
        if (best.plainLyrics) {
          const parsed = parsePlainLrc(best.plainLyrics, song.durationSec);
          if (parsed.length >= 4) {
            return {
              lyricsSource: 'lrclib-plain',
              hasSyncedLyrics: false,
              lyrics: parsed,
            };
          }
        }
      }
    } catch {
      // Try next query
    }
  }

  return {
    lyricsSource: 'pending',
    hasSyncedLyrics: false,
    lyrics: [
      { time: 0, text: `${song.title} · 许嵩` },
      { time: 10, text: `收录来源：${song.source}` },
      { time: 20, text: '（暂未匹配到公开时间戳 LRC，支持在播放器中一键导入本地 .lrc 歌词文件）' },
    ],
  };
}

function buildArticles() {
  return [
    {
      id: 'sanliangju',
      title: '《三两句》',
      subtitle: '关于创作者的心境、“异人不是艺人”与生活淬炼',
      category: '早年博客随笔',
      publishDate: '2010-11-11',
      source: '许嵩新浪博客（blog.sina.com.cn/u/1251000504）',
      summary:
        '写于 2010 年深秋的一篇著名随笔。从驾车听十年前唱片、碾过家门前满地黄叶写起，谈及身心低谷与大病一场后的顿悟，留下关于创作者与歌者关系的经典论述。',
      quote:
        '“对于单单的一个歌者来说，艺途当然是越顺畅越好；但对于一个创作者来说，生活考验越为严苛，所可能产生的思维碰撞便越剧烈——所有的坏事对创作来说全是好事。”',
      paragraphs: [
        '2010 年 11 月 11 日，正值《寻雾启示》发行后、潜心打磨第三张大碟的深秋。许嵩在博客写下《三两句》，开篇极富生活画面感：开着车听十年前的老唱片，车轮缓缓碾过家门前的满地黄叶。',
        '文中坦然记录了那段身心奔向低谷、甚至大病一场的日子，并由此提炼出影响无数乐迷的创作观——对于纯粹的歌者而言，顺风顺水自然最好；但对创作者来说，生活的严苛考验反而会激起剧烈的思维碰撞，“所有的坏事对创作来说全是好事”。',
        '同样在这篇随笔中，他留下了另一句掷地有声的自我定位：“如果我们的心跳不在一个频率，精神世界不在一个层级，听我唱歌很可能是一件乏味的事情。异人不是艺人，不太具有娱乐性和观赏性。”字句冷静、克制，却透着独立音乐人罕见的清醒底气。',
      ],
      bookColor: '#6d4c3d',
      spineLabel: '三两句',
    },
    {
      id: 'album-cover-notes-2011',
      title: '《专辑封面与音乐观》',
      subtitle: '谈“内涵”与不轻易评判他人作品的原则',
      category: '早年博客随笔',
      publishDate: '2011-03-07',
      source: '许嵩新浪博客（2011年3月7日日志）',
      summary:
        '记录《苏格拉没有底》筹备尾声甄选专辑封面的思考，阐述对“内涵”的理解，并坦言自 2008 年起几乎不与人闲聊音乐、不评价他人音乐好坏的处世原则。',
      quote:
        '“内涵如果这么容易讲出来，那自然也称不上什么内涵了。”',
      paragraphs: [
        '2011 年初春，《苏格拉没有底》即将面世。许嵩在博客中记录了挑选专辑封面视觉的幕后过程，以及面对外界频繁追问“你的歌究竟想表达什么内涵”时的温和回应。',
        '他写道，真正有余味的表达从来不是贴在封底的说明书——“内涵如果这么容易讲出来，那自然也称不上什么内涵了”。作品完成后，阐释权便交给每一位听众自己的生命体验。',
        '文中还提到自己一个延续多年的习惯：从 2008 年开始几乎不与人高谈阔论音乐，也不轻易评判其他音乐人的好坏，因为审美本就极端私人，志趣相投无需多言，志趣不合强辩徒增不快。',
      ],
      bookColor: '#3f5765',
      spineLabel: '音乐观札记',
    },
    {
      id: 'xiangxiangzhizhong-essay',
      title: '《想象之中》随笔',
      subtitle: '与没有眼睛的“苏格拉”展开超现实对话',
      category: '早年博客随笔',
      publishDate: '2011-03-14',
      source: '许嵩新浪博客（《苏格拉没有底》同名延伸随笔）',
      summary:
        '一篇极具魔幻现实主义气质的短篇散文。以“城市的尽头，背投无边的烈日，一个和我长得一模一样的人正逆光走来”开篇，借与无眼苏格拉底对话剖白对过度凝视的抽离。',
      quote:
        '“城市的尽头，背投无边的烈日，一个和我长得一模一样的人正逆光走来……”',
      paragraphs: [
        '发表于 2011 年白色情人节的《想象之中》，不仅是同名主打歌的精神延展，更是许嵩文字实验性最强的散文之一。开篇如电影分镜般凌厉：烈日背光下，叙述者与另一个自己、与没有眼睛的“苏格拉”在城市尽头相遇。',
        '“没有眼睛”构成了一枚精妙的哲学隐喻：在信息过载与外界目光无孔不入的时代，过度在意他人的审视只会让人失焦；唯有闭上肉眼向内观照，才得以触摸内心真实的渴望。',
        '整篇文章与《苏格拉没有底》的专辑母题严丝合缝——苏格拉底曾言“未经审视的生活不值得过”，而许嵩在荒诞冷幽默的笔调下，把哲学命题化作了当代青年心照不宣的精神共鸣。',
      ],
      bookColor: '#78363c',
      spineLabel: '想象之中',
    },
    {
      id: 'chuli',
      title: '《出离》',
      subtitle: '“你的音乐理想是什么？”——“我从来没有理想。”',
      category: '早年博客随笔',
      publishDate: '2011-11-06',
      source: '许嵩新浪博客（个人哲学代表随笔）',
      summary:
        '许嵩最具代表性的哲学散文。直面媒体反复追问的“音乐理想”，写下“戏毕竟是戏，享受它，但你的心能够随时出离”，展现超然清醒的生命态度。',
      quote:
        '“戏毕竟是戏，享受它，但你的心能够随时出离。”',
      paragraphs: [
        '2011 年 11 月，在经历签约唱片公司后的密集巡回与采访之后，许嵩写下《出离》。文章开篇直指娱乐访谈中最模板化的问题——“你的音乐理想是什么？”，而他给出的答案出人意料却又合乎其性格：“我从来没有理想。”',
        '他并非否定认真做事的价值，而是警惕被宏大口号和“照亮全世界的萤火虫”式自我感动所绑架。在他看来，认真投入当下的每一场演出、每一段旋律固然迷人，但更珍贵的能力是“入乎其内，出乎其外”——“戏毕竟是戏，享受它，但你的心能够随时出离”。',
        '这篇写于二十五岁的随笔，提前预言了他此后十余年在华语乐坛始终保持独立节奏、不被流量浪潮裹挟的创作轨迹。',
      ],
      bookColor: '#2c4257',
      spineLabel: '出离',
    },
    {
      id: 'mengyouji-essay',
      title: '《梦游计》随笔',
      subtitle: '玄青色天空搅动着雪花，清醒者的独行',
      category: '专辑创作手记',
      publishDate: '2012-06-29',
      source: '许嵩新浪博客（第四张专辑《梦游计》前夕随笔）',
      summary:
        '极具意识流与电影画面感的散文。以“玄青色的天空发怒般的搅动着雪花”起笔，在喧嚣世界与自我精神角落之间描绘出“梦游者”的清醒轮廓。',
      quote:
        '“玄青色的天空发怒般的搅动着雪花……”',
      paragraphs: [
        '2012 年仲夏，《梦游计》全专上线前夕，许嵩却用一场凛冽大雪作为同名博客的开篇——“玄青色的天空发怒般的搅动着雪花”。冷峻而充满动态张力的文字，一瞬间将读者拉入他构建的精神剧场。',
        '在他的词典里，“梦游”既指现代社会里随波逐流、惯性奔忙的众生相，也暗喻创作者昼夜颠倒、沉浸于声音宇宙的孤僻日常。当你拒绝跟着喧嚣起舞，在旁人眼中便成了一个格格不入的梦游者。',
        '他在另一则专辑完工感言中亦曾描述过创作收官时的微妙情绪：“像一本很喜欢的长篇小说即将读完，又像一个很难打的游戏即将打通关”——那种倾尽心力后的短暂失重，正是每一张作品真实的体温。',
      ],
      bookColor: '#483b6e',
      spineLabel: '梦游计',
    },
    {
      id: 'haishanglingguang-blog',
      title: '《海上灵光》博客篇',
      subtitle: '从一声“但愿”聊起，谈创作纯粹性与画面感',
      category: '《海上灵光》散记',
      publishDate: '2013-07-20',
      source: '许嵩新浪博客（同名随笔集出版前夕日志）',
      summary:
        '写于摄影随笔集出版与新阶段沉淀期。由一条简短的动态“但愿”引出对创作心境、外界揣测与艺术纯粹性的深度感悟。',
      quote:
        '“但凡能撩拨起人某种情绪的音乐，一定是富有画面感的。”',
      paragraphs: [
        '2013 年 7 月，许嵩在新浪博客发表《海上灵光》，为即将问世的个人首本摄影随笔集写下精神序曲。文章从一句轻描淡写的“但愿”出发，回应了创作间隙外界的种种猜测，重申音乐与文字皆源于自然流淌而非刻意营业。',
        '许嵩一向强调听觉与视觉的通感：“但凡能撩拨起人某种情绪的音乐，一定是富有画面感的。”这也是为何他的旋律总带着精确的光影、气候与空间纵深——仿佛天生适合被放进一座亮着暖灯的街角书店慢慢聆听。',
      ],
      bookColor: '#2d686b',
      spineLabel: '海上灵光·序',
    },
    {
      id: 'haishanglingguang-book',
      title: '《海上灵光》希腊风物散记',
      subtitle: '帕特农神庙、圣托里尼落日与自我审视',
      category: '《海上灵光》散记',
      publishDate: '2013-08',
      source: '摄影随笔集《海上灵光》（安徽美术出版社，2013年8月出版）',
      summary:
        '全书收录近 200 幅希腊雅典、圣托里尼、罗德岛风物摄影与逾万字随笔。以东方禅意与冷幽默观照西方古文明，谈自我成长、文化包容与艺术知音。',
      quote:
        '“需要时常拎出来检视的：自己是在努力‘做更好的自己’，还是在努力做‘他人眼中更好的自己’。”',
      paragraphs: [
        '2013 年 8 月由安徽美术出版社出版的《海上灵光》，记录了许嵩行走于雅典帕特农神庙、圣托里尼落日、埃皮道罗斯古剧场与罗德岛古城间的所见所思。他曾写道：“每到一个陌生的地方，总是先去看人，再去看景。人，才是一个地方的核心，热闹喧嚣一点不打紧，‘问君何能尔，心远地自偏’。”',
        '书中关于自我与他人的辨析尤为警醒：“人不可能全然不顾外人看法，但不必沦落到活给别人看。需要时常拎出来检视的：自己是在努力‘做更好的自己’，还是在努力做‘他人眼中更好的自己’。”',
        '谈及不同文化的理解，他引用希罗多德指出“以己度人，就不可能与这个世界搞好关系”；谈及文艺创作与知音，他借尼采之言舒展胸怀：“世界之大，总能有几个懂你的；而不懂的，彻底不感兴趣是最好——一知半解才麻烦呢。”',
      ],
      bookColor: '#245873',
      spineLabel: '海上灵光',
    },
    {
      id: 'anbo-conjecture-notes',
      title: '《安泊猜想》概念手记',
      subtitle: '在二倍速的时代里，凝结一枚听觉琥珀',
      category: '专辑创作手记',
      publishDate: '2026-06',
      source: '第九张个人全创作录音室专辑《安泊猜想》概念札记',
      summary:
        '2026 年第九张专辑《安泊猜想》的创作脉络梳理。“安泊”音译自 Amber（琥珀），将信息洪流中易逝的生命颗粒与当代观察封存定格。',
      quote:
        '“以‘安泊（Amber）’为喻，在万物追求二倍速的喧嚣里，把鲜活的个体感受稳住、定格。”',
      paragraphs: [
        '2026 年 6 月，历经五年沉淀与《呼吸之野》巡回演唱会的万千舞台后，许嵩推出第九张个人全创作录音室专辑《安泊猜想》。专辑名将英文“Amber（琥珀）”巧译为温润沉静的东方意象“安泊”——既指安放漂泊之心，亦指如琥珀凝脂般封存易逝的时间切片。',
        '全专九首曲目循序释出：《粗糙》直面过度精致与滤镜化的世界，《洛阳纸》借古典典故观照流量瞬变，《心安之地》《老歌》《出雨林记》则在唢呐、古筝、笛箫与摇滚、布鲁斯、电子的跨界编织里，呈现出从容舒展的大家气象。',
        '把 2026 年的《安泊猜想》与 2009 年的《自定义》并排陈列在《深夜书店》的木质 CD 专柜里，十七载词曲星河，在此刻完成了一次温柔的时空闭环。',
      ],
      bookColor: '#9c5a1a',
      spineLabel: '安泊猜想',
    },
  ];
}

async function main() {
  console.log('Step 1/4: Fetching all 10 official albums/EPs and their tracks from public iTunes API...');
  const studioIds = OFFICIAL_ALBUM_META.filter((a) => !a.isEarlyEp).map((a) => a.collectionId);
  const albumLookup = await fetchJsonWithRetry(
    `https://itunes.apple.com/lookup?id=${studioIds.join(',')}&entity=song&country=us&limit=200`
  );
  // Fetch early EP 情侣装 from tw storefront so track titles are in Chinese instead of US English translations
  const epLookup = await fetchJsonWithRetry(
    'https://itunes.apple.com/lookup?id=1696398723&entity=song&country=tw&limit=20'
  );
  const albumIds = OFFICIAL_ALBUM_META.map((a) => a.collectionId);

  const collectionById = new Map();
  const tracksByCollectionId = new Map();
  for (const item of [...albumLookup.results, ...epLookup.results]) {
    if (item.wrapperType === 'collection') {
      collectionById.set(item.collectionId, item);
    } else if (item.wrapperType === 'track') {
      const list = tracksByCollectionId.get(item.collectionId) || [];
      list.push(item);
      tracksByCollectionId.set(item.collectionId, list);
    }
  }

  const albums = [];
  const songs = [];
  const rawTrackNameById = new Map();
  const seenNormalizedSongKeys = new Set();

  for (const meta of OFFICIAL_ALBUM_META) {
    const col = collectionById.get(meta.collectionId);
    const tracks = (tracksByCollectionId.get(meta.collectionId) || []).sort(
      (a, b) => (a.trackNumber || 0) - (b.trackNumber || 0)
    );
    const albumCoverUrl = upgradeArtwork(col?.artworkUrl100 || '');

    albums.push({
      id: meta.id,
      itunesCollectionId: meta.collectionId,
      type: meta.type,
      albumOrder: meta.albumOrder ?? null,
      title: meta.title,
      englishTitle: meta.englishTitle,
      releaseDate: meta.releaseDate,
      year: meta.year,
      trackCount: tracks.length,
      publisher: meta.publisher,
      coverUrl: albumCoverUrl,
      localCoverPath: `/covers/${meta.id}.jpg`,
      sourceUrl: col?.collectionViewUrl || '',
      themeColor: meta.themeColor,
      accentColor: meta.accentColor,
      palette: meta.palette,
      motif: meta.motif,
      shelfRow: meta.shelfRow,
      shelfCol: meta.shelfCol,
      summary: meta.summary,
    });

    for (const t of tracks) {
      let cleanTitle = toSimplified(t.trackName || '');
      if (cleanTitle === '渲染别离') cleanTitle = '渲染离别';
      const cleanBaseTitle = cleanTitle.replace(/\s*\(.*?\)\s*/g, '').trim();
      const durSec = Math.round((t.trackTimeMillis || 240000) / 1000);
      const featuringMatch = cleanTitle.match(/\((?:with|feat\.?)\s*([^)]+)\)/i);
      let featuring = featuringMatch ? featuringMatch[1].trim() : null;
      if (!featuring && t.artistName && t.artistName.includes('&')) {
        const parts = t.artistName.split('&').map((p) => p.trim());
        const other = parts.find((p) => !/vae|许嵩|許嵩/i.test(p));
        if (other) {
          featuring = other.replace(/Isabelle Huang/i, '黄龄').replace(/Luotianyi/i, '洛天依');
        }
      }

      const songId = `${meta.id}-${String(t.trackNumber || 0).padStart(2, '0')}-${t.trackId}`;
      rawTrackNameById.set(songId, t.trackName || '');
      const normalizedKey = cleanBaseTitle.toLowerCase();
      seenNormalizedSongKeys.add(normalizedKey);

      songs.push({
        id: songId,
        itunesTrackId: t.trackId,
        title: cleanBaseTitle,
        displayTitle: cleanTitle,
        artist: '许嵩',
        featuring,
        albumId: meta.id,
        albumTitle: meta.title,
        albumType: meta.type,
        trackNumber: t.trackNumber || null,
        releaseDate: meta.releaseDate,
        year: meta.year,
        durationSec: durSec,
        durationFormatted: formatDuration(durSec),
        // STRICT COVER INHERITANCE: belongs to album -> strictly inherits album coverUrl!
        coverUrl: albumCoverUrl,
        localCoverPath: `/covers/${meta.id}.jpg`,
        coverInheritedFromAlbum: true,
        source: `${meta.type === 'EP' ? '早期EP' : '录音室专辑'}《${meta.title}》· ${meta.publisher}`,
        sourceUrl: t.trackViewUrl || col?.collectionViewUrl || '',
        previewUrl: t.previewUrl || null,
        styleTags: [meta.type === 'EP' ? '早期EP' : `第${meta.albumOrder}张专辑`, `${meta.year}年`],
        intro:
          CURATED_INTROS[cleanBaseTitle] ||
          `收录于许嵩 ${meta.year} 年发行的${meta.type === 'EP' ? '早期作品集' : '录音室专辑'}《${meta.title}》（第 ${t.trackNumber} 首），由许嵩包办词曲创作，延续了全专独特的文学叙事与音乐美学。`,
        lyricsSource: 'pending',
        hasSyncedLyrics: false,
        lyrics: [],
      });
    }
  }

  console.log(`  -> Loaded ${albums.length} albums/EPs with ${songs.length} tracks.`);

  // ==================== Step 2: Fetch all non-album official singles ====================
  console.log('Step 2/4: Fetching all official standalone singles & OSTs...');
  const artistAll = await fetchJsonWithRetry(
    'https://itunes.apple.com/lookup?id=601736777&entity=album&limit=200&country=us'
  );
  const albumIdSet = new Set(albumIds);
  const singleColIds = artistAll.results
    .filter(
      (x) =>
        x.wrapperType === 'collection' &&
        !albumIdSet.has(x.collectionId) &&
        !PRE_RELEASE_ALBUM_SINGLE_IDS.has(x.collectionId) &&
        !DUPLICATE_SINGLE_IDS.has(x.collectionId)
    )
    .map((x) => x.collectionId);

  const singleTracks = [];
  for (let i = 0; i < singleColIds.length; i += 25) {
    const chunk = singleColIds.slice(i, i + 25);
    const res = await fetchJsonWithRetry(
      `https://itunes.apple.com/lookup?id=${chunk.join(',')}&entity=song&country=us&limit=100`
    );
    singleTracks.push(...res.results.filter((x) => x.wrapperType === 'track'));
  }

  // Fetch 素颜 from tw storefront
  const suyanRes = await fetchJsonWithRetry(
    'https://itunes.apple.com/lookup?id=933793684&entity=song&country=tw'
  );
  singleTracks.push(...suyanRes.results.filter((x) => x.wrapperType === 'track'));

  const SINGLE_TITLE_FIXES = {
    'The Best of You All over the World': '全世界最好的你',
    '半城烟沙(合唱版)·新天龙八部怀旧服推广曲': '半城烟沙 (合唱版)',
  };

  const FEATURING_FIXES = {
    'Luotianyi': '洛天依',
    'Isabelle Huang': '黄龄',
    'Liu Meilin': '刘美麟',
    'Morlin': '刘美麟',
    'Jinsha': '金莎',
    'Tan Wei Wei': '谭维维',
  };

  const seenSingleNames = new Set();
  for (const t of singleTracks) {
    let rawTitle = toSimplified(t.trackName || '');
    if (rawTitle.startsWith('The Best of You All over the World')) rawTitle = '全世界最好的你';
    if (rawTitle.includes('半城烟沙') && rawTitle.includes('合唱版')) rawTitle = '半城烟沙 (合唱版)';
    const cleanBaseTitle = rawTitle
      .replace(/\s*\((?!合唱版).*?\)\s*/g, '')
      .replace(/（.*?）/g, '')
      .replace(/·.*$/, '')
      .trim();

    const dedupeKey = `${cleanBaseTitle.toLowerCase()}-${(t.releaseDate || '').slice(0, 4)}`;
    if (seenSingleNames.has(cleanBaseTitle.toLowerCase()) && !rawTitle.includes('合唱') && !rawTitle.includes('2020')) {
      continue;
    }
    if (seenSingleNames.has(dedupeKey)) continue;
    seenSingleNames.add(cleanBaseTitle.toLowerCase());
    seenSingleNames.add(dedupeKey);

    const durSec = Math.round((t.trackTimeMillis || 240000) / 1000);
    const relDate = (t.releaseDate || '2015-01-01').slice(0, 10);
    const year = Number(relDate.slice(0, 4)) || 2015;
    const singleCoverUrl = upgradeArtwork(t.artworkUrl100 || '');

    let featuring = null;
    const fMatch = toSimplified(t.trackName || '').match(/\((?:with|feat\.?)\s*([^)]+)\)/i);
    if (fMatch) {
      featuring = toSimplified(fMatch[1].trim());
    } else if (t.artistName && t.artistName.includes('&')) {
      const other = t.artistName
        .split('&')
        .map((p) => p.trim())
        .find((p) => !/vae|许嵩|許嵩/i.test(p));
      if (other) {
        featuring = toSimplified(other);
      }
    }
    if (featuring && FEATURING_FIXES[featuring]) {
      featuring = FEATURING_FIXES[featuring];
    }

    const subtitleMatch =
      toSimplified(t.collectionName || '').match(/[（(]([^）)]+)[）)]/) ||
      toSimplified(t.trackName || '').match(/[（(]([^）)]+)[）)]/);
    const ostTag =
      subtitleMatch && !/with|feat|合唱版/i.test(subtitleMatch[1]) ? subtitleMatch[1] : null;
    const isThemeSong = cleanBaseTitle === '深夜书店';
    const singleId = isThemeSong ? 'shenyeshudian' : `single-${t.trackId}`;
    rawTrackNameById.set(singleId, t.trackName || '');

    songs.push({
      id: singleId,
      itunesTrackId: t.trackId,
      title: cleanBaseTitle,
      displayTitle: featuring ? `${cleanBaseTitle} (feat. ${featuring})` : cleanBaseTitle,
      artist: '许嵩',
      featuring,
      albumId: null,
      albumTitle: null,
      albumType: 'single',
      trackNumber: null,
      releaseDate: relDate,
      year,
      durationSec: durSec,
      durationFormatted: formatDuration(durSec),
      // Standalone single: uses its OWN single cover (NOT inherited from an album)
      coverUrl: singleCoverUrl,
      localCoverPath: isThemeSong ? '/covers/shenyeshudian.jpg' : `/covers/single-${t.trackId}.jpg`,
      coverInheritedFromAlbum: false,
      source: ostTag
        ? `数字单曲（${ostTag}）· 海蝶音乐`
        : `数字单曲《${cleanBaseTitle}》· ${year}年发行`,
      sourceUrl: t.trackViewUrl || '',
      previewUrl: t.previewUrl || null,
      styleTags: [
        ...(isThemeSong ? ['项目同名主题曲', 'Jazz-HipHop'] : []),
        ostTag ? '影视/游戏主题曲' : '独立单曲',
        `${year}年`,
      ],
      intro:
        CURATED_INTROS[cleanBaseTitle] ||
        (ostTag
          ? `许嵩于 ${year} 年创作演唱的单曲（${ostTag}），精准贴合故事意境并融入标志性的个人旋律辨识度。`
          : `许嵩于 ${year} 年发布的独立数字单曲${featuring ? `（与 ${featuring} 合作）` : ''}，展现录音室专辑之外自由多元的音乐表达。`),
      lyricsSource: 'pending',
      hasSyncedLyrics: false,
      lyrics: [],
    });
  }

  // Add the 2 legendary early pre-iTunes independent singles so 2006-2007 era is complete
  const earlyClassics = [
    {
      id: 'single-duanqiaocanxue',
      itunesTrackId: null,
      title: '断桥残雪',
      displayTitle: '断桥残雪',
      artist: '许嵩',
      featuring: null,
      albumId: null,
      albumTitle: null,
      albumType: 'single',
      trackNumber: null,
      releaseDate: '2007-12-09',
      year: 2007,
      durationSec: 227,
      durationFormatted: '03:47',
      coverUrl: '',
      localCoverPath: '/covers/duanqiaocanxue.jpg',
      coverInheritedFromAlbum: false,
      source: '早期网络独立单曲 · 后收录于《Vae新歌+精选珍藏合辑》',
      sourceUrl: 'https://y.qq.com/n/ryqq/search?w=%E8%AE%B8%E5%B5%A9%20%E6%96%AD%E6%A1%A5%E6%AE%8B%E9%9B%AA',
      previewUrl: null,
      styleTags: ['早期经典', '中国风', '2007年'],
      intro: CURATED_INTROS['断桥残雪'],
      lyricsSource: 'pending',
      hasSyncedLyrics: false,
      lyrics: [],
    },
    {
      id: 'single-meiguihuadezangli',
      itunesTrackId: null,
      title: '玫瑰花的葬礼',
      displayTitle: '玫瑰花的葬礼',
      artist: '许嵩',
      featuring: null,
      albumId: null,
      albumTitle: null,
      albumType: 'single',
      trackNumber: null,
      releaseDate: '2006-05-15',
      year: 2006,
      durationSec: 261,
      durationFormatted: '04:21',
      coverUrl: '',
      localCoverPath: '/covers/meiguihuadezangli.jpg',
      coverInheritedFromAlbum: false,
      source: '早期网络独立单曲（2006年发布于个人主页）',
      sourceUrl: 'https://y.qq.com/n/ryqq/search?w=%E8%AE%B8%E5%B5%A9%20%E7%8E%AB%E7%91%B0%E8%8A%B1%E7%9A%84%E8%91%AC%E7%A4%BC',
      previewUrl: null,
      styleTags: ['早期经典', 'R&B', '2006年'],
      intro: CURATED_INTROS['玫瑰花的葬礼'],
      lyricsSource: 'pending',
      hasSyncedLyrics: false,
      lyrics: [],
    },
  ];
  songs.push(...earlyClassics);

  // Sort singles nicely by year desc (with 深夜书店 first among singles) while keeping album tracks ordered
  const albumSongs = songs.filter((s) => s.albumId !== null);
  const standaloneSingles = songs
    .filter((s) => s.albumId === null)
    .sort((a, b) => {
      if (a.id === 'shenyeshudian') return -1;
      if (b.id === 'shenyeshudian') return 1;
      return b.releaseDate.localeCompare(a.releaseDate);
    });

  const allSongs = [...standaloneSingles.slice(0, 1), ...albumSongs, ...standaloneSingles.slice(1)];
  console.log(`  -> Total songs assembled: ${allSongs.length} (${albumSongs.length} album/EP tracks + ${standaloneSingles.length} standalone singles).`);

  // ==================== Step 3: Pull synced LRC lyrics from public LRCLIB ====================
  console.log('Step 3/4: Pulling synced timestamped lyrics from public LRCLIB API...');
  const CONCURRENCY = 6;
  let completed = 0;
  let syncedCount = 0;
  let plainCount = 0;

  async function worker(queue) {
    while (queue.length > 0) {
      const song = queue.shift();
      const lrc = await fetchLyricsForSong(song, rawTrackNameById.get(song.id) || '');
      song.lyricsSource = lrc.lyricsSource;
      song.hasSyncedLyrics = lrc.hasSyncedLyrics;
      song.lyrics = lrc.lyrics;
      if (lrc.lyricsSource === 'lrclib-synced') syncedCount++;
      else if (lrc.lyricsSource === 'lrclib-plain') plainCount++;
      completed++;
      if (completed % 25 === 0 || completed === allSongs.length) {
        console.log(`  -> Lyrics progress: ${completed}/${allSongs.length} (synced: ${syncedCount}, plain: ${plainCount})`);
      }
    }
  }

  const queue = [...allSongs];
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker(queue)));

  // ==================== Step 4: Write clean JSON datasets & audit stats ====================
  console.log('Step 4/4: Writing JSON datasets to data/ ...');
  const articles = buildArticles();

  // Verify strict cover inheritance integrity
  const albumCoverById = Object.fromEntries(albums.map((a) => [a.id, a.coverUrl]));
  const coverRuleViolations = allSongs.filter(
    (s) => s.albumId !== null && s.coverUrl !== albumCoverById[s.albumId]
  ).length;

  const stats = {
    generatedAt: new Date().toISOString(),
    dataSources: {
      metadataAndCovers: 'Apple iTunes Public Lookup API (artistId=601736777)',
      lyrics: 'LRCLIB Open Synced Lyrics API (https://lrclib.net)',
      articles: '许嵩新浪博客公开随笔目录、摄影随笔集《海上灵光》及专辑官方概念资料整理',
    },
    totals: {
      studioAlbums: albums.filter((a) => a.type === 'studio_album').length,
      earlyEPs: albums.filter((a) => a.type === 'EP').length,
      totalSongs: allSongs.length,
      albumAndEpTracks: albumSongs.length,
      standaloneSingles: standaloneSingles.length,
      songsWithOfficialCoverUrl: allSongs.filter((s) => Boolean(s.coverUrl)).length,
      songsWithOfficial30sPreview: allSongs.filter((s) => Boolean(s.previewUrl)).length,
      songsWithSyncedLyrics: syncedCount,
      songsWithPlainLyrics: plainCount,
      songsMissingLyrics: allSongs.length - syncedCount - plainCount,
      articles: articles.length,
    },
    qualityChecks: {
      albumCoverInheritanceViolations: coverRuleViolations,
      allSongsHaveDuration: allSongs.every((s) => s.durationSec > 0),
      allSongsHaveIntro: allSongs.every((s) => Boolean(s.intro)),
      allSongsHaveSource: allSongs.every((s) => Boolean(s.source)),
    },
    albumBreakdown: albums.map((a) => ({
      id: a.id,
      title: a.title,
      year: a.year,
      type: a.type,
      trackCount: a.trackCount,
      hasCoverUrl: Boolean(a.coverUrl),
    })),
  };

  fs.writeFileSync(path.join(DATA_DIR, 'albums.json'), JSON.stringify(albums, null, 2), 'utf-8');
  fs.writeFileSync(path.join(DATA_DIR, 'songs.json'), JSON.stringify(allSongs, null, 2), 'utf-8');
  fs.writeFileSync(path.join(DATA_DIR, 'articles.json'), JSON.stringify(articles, null, 2), 'utf-8');
  fs.writeFileSync(path.join(DATA_DIR, 'stats.json'), JSON.stringify(stats, null, 2), 'utf-8');

  console.log('\n=== DATA PULL COMPLETE ===');
  console.log(JSON.stringify(stats.totals, null, 2));
  console.log('Quality Checks:', JSON.stringify(stats.qualityChecks));
}

main().catch((err) => {
  console.error('Fatal error during data pull:', err);
  process.exit(1);
});
