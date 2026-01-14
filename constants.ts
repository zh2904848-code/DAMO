
export const TYPOGRAPHY_OPTIONS = [
  { id: 'auto', category: 'AI', name: '⚡️ 智能匹配 (Auto-Match)', headFamily: "'Inter', sans-serif", headWeight: 700, headSample: "SMART TYPO", bodyFamily: "'Inter', sans-serif", bodySample: "AI selects best font based on style", desc: "AI 自动选择最佳字体方案" },
  { id: 'amazon_standard', category: 'Sans', name: '电商标准 (Standard)', headFamily: "'Oswald', sans-serif", headWeight: 700, headSample: "BATTERY LIFE", bodyFamily: "'Lato', sans-serif", bodySample: "Up to 40 hours playtime", desc: "热销爆款: 高效清晰" },
  { id: 'modern_luxury', category: 'Serif', name: '现代轻奢 (Modern Luxury)', headFamily: "'Cinzel', serif", headWeight: 600, headSample: "ELEGANCE", bodyFamily: "'Lato', sans-serif", bodySample: "Timeless beauty & grace", desc: "珠宝/香氛: 经典罗马风" },
  { id: 'geo_minimal', category: 'Sans', name: '几何极简 (Geometric)', headFamily: "'Poppins', sans-serif", headWeight: 600, headSample: "Smart Tech", bodyFamily: "'Open Sans', sans-serif", bodySample: "Clean interface design", desc: "App/智能硬件: 圆润现代" },
  { id: 'editorial_chic', category: 'Serif', name: '杂志编辑 (Editorial)', headFamily: "'DM Serif Display', serif", headWeight: 400, headSample: "Vogue Living", bodyFamily: "'DM Sans', sans-serif", bodySample: "Curated lifestyle selection", desc: "家居/美妆: 高级阅读感" },
  { id: 'urban_poster', category: 'Display', name: '街头海报 (Poster)', headFamily: "'Bebas Neue', sans-serif", headWeight: 400, headSample: "STREET WEAR", bodyFamily: "'Montserrat', sans-serif", bodySample: "Bold moves only", desc: "运动/潮牌: 强力视觉" },
  { id: 'modern_impact', category: 'Sans', name: '高压视觉 (High Impact)', headFamily: "'Montserrat', sans-serif", headWeight: 900, headSample: "ULTRASOUND", bodyFamily: "'Inter', sans-serif", bodySample: "Active Noise Cancellation", desc: "Apple/Nike: 粗犷整洁" },
  { id: 'luxury_editorial', category: 'Serif', name: '古典奢华 (Classic Lux)', headFamily: "'Playfair Display', serif", headWeight: 700, headSample: "Premium Care", bodyFamily: "'Lato', sans-serif", bodySample: "Enriched with Vitamin E", desc: "Vogue/Rolex: 传统优雅" },
  { id: 'tech_hud', category: 'Mono', name: '极客数据 (Tech Specs)', headFamily: "'Share Tech Mono', monospace", headWeight: 400, headSample: "CORE_I9_GEN", bodyFamily: "'Inter', sans-serif", bodySample: "Thermal Velocity Boost", desc: "电竞游戏: 未来感" },
  { id: 'organic_friendly', category: 'Script', name: '亲和手写 (Organic)', headFamily: "'Caveat', cursive", headWeight: 700, headSample: "Natural Fresh", bodyFamily: "'Lato', sans-serif", bodySample: "100% Organic Cotton", desc: "母婴/环保: 亲和自然" },
  { id: 'minimal_swiss', category: 'Sans', name: '瑞士极简 (Swiss)', headFamily: "'Roboto', sans-serif", headWeight: 700, headSample: "PRECISION", bodyFamily: "'Roboto', sans-serif", bodySample: "German engineering", desc: "博朗/医疗: 严谨极简" },
  { id: 'bold_industrial', category: 'Display', name: '重工硬派 (Industrial)', headFamily: "'Anton', sans-serif", headWeight: 400, headSample: "HEAVY DUTY", bodyFamily: "'Roboto Condensed', sans-serif", bodySample: "Reinforced steel", desc: "工具/汽车: 强硬工业" },
  { id: 'elegant_script', category: 'Script', name: '浪漫手书 (Script)', headFamily: "'Dancing Script', cursive", headWeight: 700, headSample: "With Love", bodyFamily: "'Lato', sans-serif", bodySample: "Perfect gift idea", desc: "珠宝/礼品: 浪漫手写" },
  { id: 'sports_action', category: 'Display', name: '运动机能 (Action)', headFamily: "'Exo 2', sans-serif", headWeight: 700, headSample: "MAX SPEED", bodyFamily: "'Roboto', sans-serif", bodySample: "Performance fabric", desc: "健身/补剂: 速度机能" },
  
  // --- NEW ADDITIONS ---
  { id: 'sci_fi_future', category: 'Display', name: '科幻未来 (Sci-Fi)', headFamily: "'Orbitron', sans-serif", headWeight: 700, headSample: "CYBERNETIC", bodyFamily: "'Exo 2', sans-serif", bodySample: "Advanced AI integration", desc: "无人机/VR: 赛博朋克" },
  { id: 'vintage_poster', category: 'Serif', name: '复古海报 (Vintage)', headFamily: "'Abril Fatface', serif", headWeight: 400, headSample: "The Classic", bodyFamily: "'Lato', sans-serif", bodySample: "Est. 1985 Heritage", desc: "咖啡/皮具: 复古情怀" },
  { id: 'handmade_craft', category: 'Script', name: '手作工坊 (Handmade)', headFamily: "'Patrick Hand', cursive", headWeight: 400, headSample: "Hand Crafted", bodyFamily: "'Open Sans', sans-serif", bodySample: "Made with love and care", desc: "手工皂/烘焙: 温暖手作" },
  { id: 'soft_tech', category: 'Sans', name: '圆润科技 (Soft Tech)', headFamily: "'Nunito', sans-serif", headWeight: 700, headSample: "Smart Home", bodyFamily: "'Nunito', sans-serif", bodySample: "Friendly user interface", desc: "智能家居/母婴电子: 亲和科技" },
  { id: 'luxury_modern', category: 'Serif', name: '摩登雅致 (Modern Chic)', headFamily: "'Prata', serif", headWeight: 400, headSample: "PURE SILK", bodyFamily: "'Lato', sans-serif", bodySample: "Luxury bedding collection", desc: "高定服装/丝绸: 纤细优雅" },
  { id: 'loud_condensed', category: 'Display', name: '紧凑醒目 (Headline)', headFamily: "'Fjalla One', sans-serif", headWeight: 400, headSample: "SALE EVENT", bodyFamily: "'Roboto', sans-serif", bodySample: "Limited time offer only", desc: "促销/大标题: 窄体冲击" },
  { id: 'kids_fun', category: 'Sans', name: '童趣乐园 (Playful)', headFamily: "'Fredoka', sans-serif", headWeight: 600, headSample: "Yummy Time", bodyFamily: "'Quicksand', sans-serif", bodySample: "Safe for kids to play", desc: "玩具/零食: 圆润可爱" },
  { id: 'wedding_elegant', category: 'Script', name: '婚庆典雅 (Elegant)', headFamily: "'Great Vibes', cursive", headWeight: 400, headSample: "Save the Date", bodyFamily: "'Montserrat', sans-serif", bodySample: "A moment to remember", desc: "婚庆/花艺: 飘逸书法" },
  { id: 'coder_mono', category: 'Mono', name: '代码极客 (Developer)', headFamily: "'Source Code Pro', monospace", headWeight: 600, headSample: "SYSTEM_READY", bodyFamily: "'Inter', sans-serif", bodySample: "Console.log('Hello World')", desc: "键盘/极客周边: 纯正代码风" },
  { id: 'strong_slab', category: 'Serif', name: '力量衬线 (Slab)', headFamily: "'Roboto Slab', serif", headWeight: 700, headSample: "RUGGED", bodyFamily: "'Roboto', sans-serif", bodySample: "Built for tough environments", desc: "户外/工装: 坚固可靠" }
];

export const STRUCTURAL_TAGS = [
  { label: '正面全身 (@Base)', value: '@Base', desc: '用于锁定产品整体外观和比例 (基准图)' },
  { label: '使用场景 (@Usage)', value: '@Usage', desc: '展示产品在真实环境中的使用状态' },
  { label: '功能演示 (@Function)', value: '@Function', desc: '展示产品的特定功能或操作方式' },
  { label: '背面视图 (@Back)', value: '@Back', desc: '产品的背面结构参考' },
  { label: '打开状态 (@OpenState)', value: '@OpenState', desc: '展示内部结构或展开形态' },
  { label: '闭合状态 (@CloseState)', value: '@CloseState', desc: '展示收纳或关闭形态' },
  { label: '局部细节 (@Detail)', value: '@Detail', desc: '仅参考此图的局部特征' },
  { label: '材质纹理 (@Texture)', value: '@Texture', desc: '参考此图的表面材质' },
  { label: '尺寸参照 (@Size)', value: '@Size', desc: '包含尺寸标注的图片' }
];

export const CORE_VALUES = [
  "独居租房党 / 宿舍学生 (Urban Renter & Dorm Dweller)",
  "新居装修 / 乔迁一族 (New Homeowner & Renovator)",
  "家庭守护者 / 宝妈宝爸 (Family Manager & Parent)",
  "银发关怀族 (Active Seniors & Caregivers)",
  "忙碌职场精英 (Busy Professional & Digital Nomad)",
  "环保与自然主义者 (Eco-Conscious & Minimalist)",
  "审美挑剔的生活家 (Aesthetic Driven & Design Lover)",
  "健康自律 / 生物黑客 (Wellness & Biohacker)",
  "科技发烧友 / 参数党 (Tech Early Adopter & Geek)",
  "宠物家长 (Devoted Pet Parent)",
  "户外探索与旅行者 (Outdoor Adventurer & Traveler)",
  "节日与情感送礼者 (Gift Giver & Occasion Shopper)"
];

export const AESTHETICS = [
  "极简现代 (Modern Minimalist) - 针对都市精英/追求秩序感",
  "现代农场 (Modern Farmhouse) - 针对美国家庭/郊区生活",
  "波西米亚 (Bohemian / Boho) - 针对年轻女性/租房/艺术爱好者",
  "北欧/日式 (Scandi & Japandi) - 针对普适大众/追求舒适温馨",
  "中世纪复古 (Mid-Century Modern) - 针对品味中产/设计爱好者",
  "工业风 (Industrial) - 针对男性/单身公寓/Loft住户",
  "现代轻奢 (Modern Glam) - 针对高消费女性/精致主义者",
  "电竞/科技 (Cyber & Gaming) - 针对3C玩家/Z世代"
];

export const HOUSING_TYPES = [
  "郊区独立屋 (Suburban Single-Family) - 对应最大的客户群，空间充裕",
  "城市大平层/顶层公寓 (Urban Penthouse / Large Flat) - 对应高层豪宅，关注电梯入户尺寸",
  "开放式Loft (Open-Concept Loft) - 对应工业风/改建仓库，空间巨大无隔断",
  "度假别墅 (Vacation Villa / Estate) - 对应高端第二居所"
];

export const CATEGORY_HIERARCHY: Record<string, string[]> = {
  "家具 (Furniture)": ["客厅: 沙发 / Couch", "客厅: 电视柜 / TV Stand", "客厅: 茶几 / Coffee Table", "卧室: 斗柜 / Chest of Drawers", "卧室: 化妆柜 / Vanity Table", "卧室: 床头柜 / Nightstand", "收纳: 收纳篮 / Storage Baskets"],
  "家纺与软装 (Home Textiles)": ["室内沙发套 (Indoor Sofa Slipcovers)", "床品 (Bedding)", "地毯 (Rugs)"],
  "健康与个护 (Health & Personal Care)": ["冷热疗法: 冷敷包 (Cold Packs)", "冷热疗法: 冷热两用包 (Hot & Cold Packs)", "眼部护理: 冰敷眼罩 (Eye Masks)", "护具支持: 护具/护膝 (Braces & Supports)", "睡眠辅助: 睡眠眼罩 (Sleep Masks)"],
  "玩具与游戏 (Toys & Games)": ["桌面游戏: 棋盘游戏 (Board Games)", "传统游戏: 象棋/国际象棋 (Chess & Traditional Games)", "旅行: 便携棋牌 (Travel Games)"],
  "宠物用品 (Pet Supplies)": ["出行: 宠物背包 (Pet Carrier)", "出行: 车载垫 (Car Seat Cover)", "喂食: 喂食器 (Pet Feeder)", "家具: 猫爬架 (Cat Tree)"],
  "庭院与花园 (Patio & Garden)": ["泳池维护: 清洗机 (Pool Cleaner)", "户外家具: 庭院桌椅 (Patio Furniture)", "防护罩: 户外家具罩 (Outdoor Furniture Covers)"],
  "3C电子 with 科技 (Electronics)": ["智能配件 (Smart Accessories)", "办公电子 (Home Office)"],
  "箱包 (Luggage & Bags)": ["旅行: 行李箱 (Travel Luggage)", "日常: 双肩包/手袋 (Daily Bags)"]
};

export const COMMENT_CYCLES: Record<string, string> = {
  "家具 (Furniture)": "Within 2 years",
  "家纺与软装 (Home Textiles)": "Within 1 year",
  "健康与个护 (Health & Personal Care)": "Within 1 year",
  "玩具与游戏 (Toys & Games)": "Within 1 year",
  "宠物用品 (Pet Supplies)": "Within 1 year",
  "庭院与花园 (Patio & Garden)": "Within 2 years",
  "3C电子 with 科技 (Electronics)": "Within 6 months",
  "箱包 (Luggage & Bags)": "Within 2 years"
};
