import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
const dbPath = path.join(process.cwd(), 'data', 'xiexiu.db');
const dataDir = path.dirname(dbPath);
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}
const audioDir = path.join(dataDir, 'audio');
if (!fs.existsSync(audioDir)) {
    fs.mkdirSync(audioDir, { recursive: true });
}
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS config (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    is_admin INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS words (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL DEFAULT 'default',
    english TEXT NOT NULL,
    chinese TEXT NOT NULL,
    black_dots INTEGER DEFAULT 0,
    level TEXT CHECK(level IN ('A1','A2','B1','B2')) NOT NULL,
    status TEXT CHECK(status IN ('new','learning','learned')) DEFAULT 'new',
    last_reviewed TEXT,
    next_review TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS articles (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL DEFAULT 'default',
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    level TEXT CHECK(level IN ('A1','A2','B1','B2')) NOT NULL,
    word_count INTEGER NOT NULL,
    audio_url TEXT,
    current_step INTEGER DEFAULT 1,
    completed INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS article_pages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
    page_order INTEGER NOT NULL,
    image TEXT NOT NULL,
    text TEXT NOT NULL,
    translation TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS review_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL DEFAULT 'default',
    word_id TEXT NOT NULL REFERENCES words(id),
    reviewed_at TEXT DEFAULT (datetime('now')),
    result TEXT CHECK(result IN ('forgot','remembered')) NOT NULL
  );

  CREATE TABLE IF NOT EXISTS stats (
    key TEXT NOT NULL,
    user_id TEXT NOT NULL DEFAULT 'default',
    value INTEGER DEFAULT 0,
    PRIMARY KEY (key, user_id)
  );

  CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT CHECK(type IN ('api','ai','tts','error','system')) NOT NULL,
    message TEXT NOT NULL,
    detail TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS announcements (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS checkins (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    checkin_date TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(user_id, checkin_date)
  );

  CREATE TABLE IF NOT EXISTS listening_tracks (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    article_id TEXT,
    title TEXT NOT NULL,
    audio_url TEXT NOT NULL,
    level TEXT NOT NULL DEFAULT 'A1',
    duration_seconds INTEGER DEFAULT 0,
    transcript TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);
// Insert default config if not exists
const insertConfig = db.prepare('INSERT OR IGNORE INTO config (key, value) VALUES (?, ?)');
const defaultConfigs = [
    ['ai_provider', 'openai'],
    ['ai_api_key', ''],
    ['ai_model', 'gpt-4'],
    ['ai_base_url', ''],
    ['tts_provider', 'edge-tts'],
    ['tts_voice', 'en-US-AriaNeural'],
    ['tts_api_key', ''],
    ['daily_word_count', '50'],
    ['default_level', 'A1'],
];
for (const [key, value] of defaultConfigs) {
    insertConfig.run(key, value);
}
// Insert default admin user (password: admin123)
const hashPassword = (pwd) => crypto.createHash('sha256').update(pwd).digest('hex');
db.prepare('INSERT OR IGNORE INTO users (id, username, password, is_admin) VALUES (?, ?, ?, 1)').run('admin_default', 'admin', hashPassword('admin123'));
// Insert default stats for 'default' user
const insertStat = db.prepare('INSERT OR IGNORE INTO stats (key, user_id, value) VALUES (?, ?, ?)');
const defaultStats = [
    ['streak', 'default', 0],
    ['total_words_learned', 'default', 0],
    ['total_articles_read', 'default', 0],
    ['total_listening_minutes', 'default', 0],
];
for (const [key, uid, value] of defaultStats) {
    insertStat.run(key, uid, value);
}
// Seed recommended words if not exists
const recommendedWordCount = db.prepare("SELECT COUNT(*) as cnt FROM words WHERE user_id = 'system'").get();
if (recommendedWordCount.cnt === 0) {
    const insertWord = db.prepare('INSERT OR IGNORE INTO words (id, user_id, english, chinese, level) VALUES (?, ?, ?, ?, ?)');
    const recommendedWords = [
        // A1 words
        ['the', '这个/那个', 'A1'], ['a', '一个', 'A1'], ['an', '一个', 'A1'], ['I', '我', 'A1'], ['you', '你', 'A1'], ['he', '他', 'A1'], ['she', '她', 'A1'], ['it', '它', 'A1'], ['we', '我们', 'A1'], ['they', '他们', 'A1'], ['is', '是', 'A1'], ['am', '是', 'A1'], ['are', '是', 'A1'], ['was', '是(过去)', 'A1'], ['were', '是(过去)', 'A1'], ['have', '有', 'A1'], ['has', '有', 'A1'], ['do', '做', 'A1'], ['does', '做', 'A1'], ['can', '能', 'A1'], ['go', '去', 'A1'], ['come', '来', 'A1'], ['see', '看见', 'A1'], ['know', '知道', 'A1'], ['want', '想要', 'A1'], ['like', '喜欢', 'A1'], ['look', '看', 'A1'], ['use', '使用', 'A1'], ['find', '找到', 'A1'], ['give', '给', 'A1'], ['tell', '告诉', 'A1'], ['say', '说', 'A1'], ['think', '认为', 'A1'], ['make', '制作', 'A1'], ['eat', '吃', 'A1'], ['drink', '喝', 'A1'], ['sleep', '睡觉', 'A1'], ['run', '跑', 'A1'], ['walk', '走', 'A1'], ['play', '玩', 'A1'], ['read', '读', 'A1'], ['write', '写', 'A1'], ['speak', '说', 'A1'], ['listen', '听', 'A1'], ['open', '打开', 'A1'], ['close', '关闭', 'A1'], ['start', '开始', 'A1'], ['stop', '停止', 'A1'], ['help', '帮助', 'A1'], ['work', '工作', 'A1'], ['love', '爱', 'A1'], ['live', '生活', 'A1'], ['learn', '学习', 'A1'], ['teach', '教', 'A1'], ['buy', '买', 'A1'], ['sell', '卖', 'A1'], ['house', '房子', 'A1'], ['home', '家', 'A1'], ['school', '学校', 'A1'], ['book', '书', 'A1'], ['water', '水', 'A1'], ['food', '食物', 'A1'], ['time', '时间', 'A1'], ['day', '天', 'A1'], ['night', '夜晚', 'A1'], ['morning', '早上', 'A1'], ['year', '年', 'A1'], ['man', '男人', 'A1'], ['woman', '女人', 'A1'], ['child', '孩子', 'A1'], ['friend', '朋友', 'A1'], ['family', '家庭', 'A1'], ['mother', '妈妈', 'A1'], ['father', '爸爸', 'A1'], ['name', '名字', 'A1'], ['dog', '狗', 'A1'], ['cat', '猫', 'A1'], ['car', '汽车', 'A1'], ['tree', '树', 'A1'], ['sun', '太阳', 'A1'], ['moon', '月亮', 'A1'], ['star', '星星', 'A1'], ['big', '大的', 'A1'], ['small', '小的', 'A1'], ['good', '好的', 'A1'], ['bad', '坏的', 'A1'], ['new', '新的', 'A1'], ['old', '老的', 'A1'], ['long', '长的', 'A1'], ['short', '短的', 'A1'], ['happy', '快乐的', 'A1'], ['sad', '悲伤的', 'A1'], ['beautiful', '美丽的', 'A1'], ['red', '红色', 'A1'], ['blue', '蓝色', 'A1'], ['green', '绿色', 'A1'], ['white', '白色', 'A1'], ['black', '黑色', 'A1'], ['one', '一', 'A1'], ['two', '二', 'A1'], ['three', '三', 'A1'], ['four', '四', 'A1'], ['five', '五', 'A1'], ['six', '六', 'A1'], ['seven', '七', 'A1'], ['eight', '八', 'A1'], ['nine', '九', 'A1'], ['ten', '十', 'A1'], ['yes', '是', 'A1'], ['no', '不', 'A1'], ['and', '和', 'A1'], ['but', '但是', 'A1'], ['or', '或者', 'A1'], ['in', '在...里', 'A1'], ['on', '在...上', 'A1'], ['at', '在', 'A1'], ['to', '到', 'A1'], ['for', '为了', 'A1'], ['with', '和...一起', 'A1'], ['from', '从', 'A1'], ['this', '这个', 'A1'], ['that', '那个', 'A1'], ['my', '我的', 'A1'], ['your', '你的', 'A1'], ['what', '什么', 'A1'], ['where', '哪里', 'A1'], ['when', '什么时候', 'A1'], ['how', '怎样', 'A1'], ['who', '谁', 'A1'],
        // A2 words
        ['always', '总是', 'A2'], ['never', '从不', 'A2'], ['often', '经常', 'A2'], ['sometimes', '有时', 'A2'], ['usually', '通常', 'A2'], ['already', '已经', 'A2'], ['also', '也', 'A2'], ['maybe', '也许', 'A2'], ['together', '一起', 'A2'], ['again', '再次', 'A2'], ['already', '已经', 'A2'], ['enough', '足够', 'A2'], ['still', '仍然', 'A2'], ['yet', '还', 'A2'], ['already', '已经', 'A2'], ['around', '周围', 'A2'], ['away', '离开', 'A2'], ['back', '回来', 'A2'], ['down', '向下', 'A2'], ['even', '甚至', 'A2'], ['here', '这里', 'A2'], ['just', '只是', 'A2'], ['now', '现在', 'A2'], ['out', '出去', 'A2'], ['over', '超过', 'A2'], ['right', '正确', 'A2'], ['then', '然后', 'A2'], ['there', '那里', 'A2'], ['through', '通过', 'A2'], ['under', '在...下', 'A2'], ['up', '向上', 'A2'], ['after', '之后', 'A2'], ['before', '之前', 'A2'], ['between', '之间', 'A2'], ['during', '期间', 'A2'], ['until', '直到', 'A2'], ['because', '因为', 'A2'], ['although', '虽然', 'A2'], ['however', '然而', 'A2'], ['therefore', '因此', 'A2'], ['believe', '相信', 'A2'], ['happen', '发生', 'A2'], ['become', '变成', 'A2'], ['seem', '似乎', 'A2'], ['feel', '感觉', 'A2'], ['keep', '保持', 'A2'], ['let', '让', 'A2'], ['put', '放', 'A2'], ['bring', '带来', 'A2'], ['take', '拿', 'A2'], ['show', '展示', 'A2'], ['hear', '听到', 'A2'], ['play', '播放', 'A2'], ['move', '移动', 'A2'], ['turn', '转动', 'A2'], ['try', '尝试', 'A2'], ['need', '需要', 'A2'], ['ask', '问', 'A2'], ['call', '叫/打电话', 'A2'], ['hand', '手', 'A2'], ['head', '头', 'A2'], ['eye', '眼睛', 'A2'], ['face', '脸', 'A2'], ['door', '门', 'A2'], ['window', '窗户', 'A2'], ['room', '房间', 'A2'], ['city', '城市', 'A2'], ['country', '国家', 'A2'], ['world', '世界', 'A2'], ['place', '地方', 'A2'], ['thing', '东西', 'A2'], ['people', '人们', 'A2'], ['money', '钱', 'A2'], ['story', '故事', 'A2'], ['problem', '问题', 'A2'], ['idea', '想法', 'A2'], ['question', '问题', 'A2'], ['answer', '回答', 'A2'], ['reason', '原因', 'A2'], ['change', '改变', 'A2'], ['different', '不同的', 'A2'], ['important', '重要的', 'A2'], ['possible', '可能的', 'A2'], ['young', '年轻的', 'A2'], ['early', '早的', 'A2'], ['late', '迟到的', 'A2'], ['fast', '快的', 'A2'], ['slow', '慢的', 'A2'], ['easy', '容易的', 'A2'], ['hard', '困难的', 'A2'], ['free', '自由的', 'A2'], ['full', '满的', 'A2'], ['empty', '空的', 'A2'], ['ready', '准备好的', 'A2'], ['able', '有能力的', 'A2'], ['sure', '确定的', 'A2'], ['afraid', '害怕的', 'A2'], ['angry', '生气的', 'A2'], ['tired', '疲倦的', 'A2'], ['hungry', '饥饿的', 'A2'], ['money', '金钱', 'A2'], ['minute', '分钟', 'A2'], ['hour', '小时', 'A2'], ['week', '周', 'A2'], ['month', '月', 'A2'], ['today', '今天', 'A2'], ['tomorrow', '明天', 'A2'], ['yesterday', '昨天', 'A2'], ['breakfast', '早餐', 'A2'], ['lunch', '午餐', 'A2'], ['dinner', '晚餐', 'A2'], ['table', '桌子', 'A2'], ['chair', '椅子', 'A2'], ['phone', '电话', 'A2'], ['computer', '电脑', 'A2'], ['email', '邮件', 'A2'], ['letter', '信', 'A2'], ['paper', '纸', 'A2'], ['music', '音乐', 'A2'], ['movie', '电影', 'A2'], ['game', '游戏', 'A2'], ['sport', '运动', 'A2'], ['football', '足球', 'A2'], ['basketball', '篮球', 'A2'], ['swimming', '游泳', 'A2'], ['cooking', '烹饪', 'A2'], ['shopping', '购物', 'A2'], ['travel', '旅行', 'A2'], ['holiday', '假期', 'A2'], ['birthday', '生日', 'A2'], ['party', '派对', 'A2'], ['gift', '礼物', 'A2'], ['flower', '花', 'A2'], ['garden', '花园', 'A2'], ['river', '河流', 'A2'], ['mountain', '山', 'A2'], ['ocean', '海洋', 'A2'], ['beach', '海滩', 'A2'], ['island', '岛', 'A2'], ['forest', '森林', 'A2'], ['animal', '动物', 'A2'], ['bird', '鸟', 'A2'], ['fish', '鱼', 'A2'], ['horse', '马', 'A2'], ['doctor', '医生', 'A2'], ['teacher', '老师', 'A2'], ['student', '学生', 'A2'], ['driver', '司机', 'A2'], ['farmer', '农民', 'A2'], ['police', '警察', 'A2'], ['manager', '经理', 'A2'], ['king', '国王', 'A2'], ['queen', '女王', 'A2'],
    ];
    const insertMany = db.transaction(() => {
        for (const [english, chinese, level] of recommendedWords) {
            const id = `sys_${english}_${level}`;
            insertWord.run(id, 'system', english, chinese, level);
        }
    });
    insertMany();
}
export default db;
