
import React from 'react';
import { LayoutTemplate, ImageType } from '../types';

interface LayoutPreviewProps {
  layout: LayoutTemplate;
  className?: string;
}

export const LayoutPreview: React.FC<LayoutPreviewProps> = ({ layout, className = "" }) => {
  return (
    <div className={`relative bg-slate-950 aspect-square overflow-hidden border border-slate-800 ${className}`}>
      {/* Grid Container */}
      <div className={`grid w-full h-full p-2 gap-1 ${layout.gridConfig}`}>
        {layout.elements.map((el, idx) => (
          <div 
            key={idx}
            className={`
              flex items-center justify-center text-[8px] sm:text-[10px] text-center font-medium rounded p-0.5 break-words leading-tight transition-all duration-300 shadow-sm overflow-hidden
              ${el.type === 'image' ? 'bg-indigo-900/30 text-indigo-300 border border-indigo-500/20' : ''}
              ${el.type === 'text' ? 'bg-slate-800/40 text-slate-400 border border-slate-700/50 border-dashed' : ''}
              ${el.type === 'icon' ? 'bg-sky-900/30 text-sky-500 rounded-full border border-sky-500/20' : ''}
            `}
            style={{ gridArea: el.area }}
            title={el.label}
          >
            {el.label}
          </div>
        ))}
      </div>
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-slate-950 to-transparent pt-6 pb-2 px-3 pointer-events-none">
         <div className="text-[10px] text-slate-500 uppercase tracking-wider font-bold opacity-0 transition-opacity">Preview</div>
      </div>
    </div>
  );
};

export const COMMON_LAYOUTS: LayoutTemplate[] = [
  // ==========================================
  // 1. 主图 (Hero / Main)
  // ==========================================
  {
    id: 'main-hero',
    name: '经典主图 (Classic Hero)',
    description: '产品居中，白底最大化展示，符合亚马逊主图规范，CTR 优化。',
    type: ImageType.MAIN,
    category: '主图',
    gridConfig: 'grid-cols-1 grid-rows-1',
    elements: [{ type: 'image', label: '产品主体 (85% 占比)', area: '1 / 1 / 2 / 2' }]
  },
  {
    id: 'bundle-kit',
    name: '全家福套装 (Bundle Kit)',
    description: '展示包装清单，营造"物超所值"的感觉。',
    type: ImageType.MAIN,
    category: '主图',
    gridConfig: 'grid-cols-3 grid-rows-3',
    elements: [
      { type: 'image', label: '主产品', area: '1 / 1 / 3 / 3' },
      { type: 'image', label: '配件 A', area: '1 / 3 / 2 / 4' },
      { type: 'image', label: '配件 B', area: '2 / 3 / 3 / 4' },
      { type: 'text', label: '包装清单', area: '3 / 1 / 4 / 4' },
    ]
  },
  {
    id: 'main-angle',
    name: '45度角展示 (45° Angle)',
    description: '最具立体感的产品展示角度，展现侧面厚度和正面细节。',
    type: ImageType.MAIN,
    category: '主图',
    gridConfig: 'grid-cols-1 grid-rows-1',
    elements: [{ type: 'image', label: '45°侧视图', area: '1 / 1 / 2 / 2' }]
  },
  {
    id: 'main-packaging',
    name: '含包装展示 (With Box)',
    description: '产品与精美包装盒并列，适合礼品属性强的产品。',
    type: ImageType.MAIN,
    category: '主图',
    gridConfig: 'grid-cols-2 grid-rows-1',
    elements: [
      { type: 'image', label: '包装盒', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: '产品主体', area: '1 / 2 / 2 / 3' }
    ]
  },
  {
    id: 'main-floating',
    name: '悬浮投影 (Levitation)',
    description: '产品轻微悬浮带投影，增加轻盈感和高级感。',
    type: ImageType.MAIN,
    category: '主图',
    gridConfig: 'grid-cols-1 grid-rows-4',
    elements: [
      { type: 'image', label: '悬浮产品', area: '1 / 1 / 4 / 2' },
      { type: 'text', label: '底部阴影', area: '4 / 1 / 5 / 2' }
    ]
  },
  {
    id: 'main-colors',
    name: '多色展示 (Color Variants)',
    description: '展示主推色，并在旁罗列其他颜色选项气泡。',
    type: ImageType.MAIN,
    category: '主图',
    gridConfig: 'grid-cols-4 grid-rows-4',
    elements: [
      { type: 'image', label: '主推颜色产品', area: '1 / 1 / 5 / 4' },
      { type: 'icon', label: '色1', area: '1 / 4 / 2 / 5' },
      { type: 'icon', label: '色2', area: '2 / 4 / 3 / 5' },
      { type: 'icon', label: '色3', area: '3 / 4 / 4 / 5' }
    ]
  },
  {
    id: 'main-badge',
    name: '徽章背书 (With Badge)',
    description: '带有 Best Seller 或 New Release 徽章预留位的主图。',
    type: ImageType.MAIN,
    category: '主图',
    gridConfig: 'grid-cols-3 grid-rows-3',
    elements: [
      { type: 'image', label: '产品主体', area: '1 / 1 / 4 / 4' },
      { type: 'icon', label: 'Badge', area: '1 / 1 / 2 / 2' }
    ]
  },

  // ==========================================
  // 2. 场景图 (Lifestyle)
  // ==========================================
  {
    id: 'social-story',
    name: '社媒种草 (Social/UGC)',
    description: '模仿 Instagram Story 风格，沉浸感强，适合移动端。',
    type: ImageType.LIFESTYLE,
    category: '场景图',
    gridConfig: 'grid-cols-1 grid-rows-6',
    elements: [
      { type: 'image', label: '真实生活场景 (Full Bleed)', area: '1 / 1 / 7 / 2' },
      { type: 'text', label: '用户评价/Tag', area: '5 / 1 / 6 / 2' },
    ]
  },
  {
    id: 'life-cinematic',
    name: '电影感宽屏 (Cinematic Wide)',
    description: '模拟 16:9 电影画面，上下留黑边或文字区，叙事感强。',
    type: ImageType.LIFESTYLE,
    category: '场景图',
    gridConfig: 'grid-cols-1 grid-rows-4',
    elements: [
      { type: 'image', label: '宽屏场景图', area: '2 / 1 / 4 / 2' },
      { type: 'text', label: 'Slogan', area: '4 / 1 / 5 / 2' },
      { type: 'text', label: 'Title', area: '1 / 1 / 2 / 2' }
    ]
  },
  {
    id: 'life-split-h',
    name: '上下分屏 (Split Horizontal)',
    description: '上方展示宏大场景，下方展示产品特写或文案。',
    type: ImageType.LIFESTYLE,
    category: '场景图',
    gridConfig: 'grid-cols-1 grid-rows-2',
    elements: [
      { type: 'image', label: '远景氛围', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: '近景特写', area: '2 / 1 / 3 / 2' }
    ]
  },
  {
    id: 'life-collage',
    name: '生活拼贴 (Collage)',
    description: '一张主场景图搭配两张小的细节场景图，展示多用途。',
    type: ImageType.LIFESTYLE,
    category: '场景图',
    gridConfig: 'grid-cols-3 grid-rows-2',
    elements: [
      { type: 'image', label: '主场景 (客厅)', area: '1 / 1 / 3 / 3' },
      { type: 'image', label: '副场景1', area: '1 / 3 / 2 / 4' },
      { type: 'image', label: '副场景2', area: '2 / 3 / 3 / 4' }
    ]
  },
  {
    id: 'life-pov',
    name: '第一人称 (POV Hand)',
    description: '手持产品的主观视角，增加代入感，适合小家电/工具。',
    type: ImageType.LIFESTYLE,
    category: '场景图',
    gridConfig: 'grid-cols-1 grid-rows-1',
    elements: [
      { type: 'image', label: '手持产品视角', area: '1 / 1 / 2 / 2' }
    ]
  },
  {
    id: 'life-focus',
    name: '大光圈虚化 (Depth Focus)',
    description: '前景清晰，背景深度虚化，突出主体在环境中的位置。',
    type: ImageType.LIFESTYLE,
    category: '场景图',
    gridConfig: 'grid-cols-3 grid-rows-3',
    elements: [
      { type: 'image', label: '虚化环境背景', area: '1 / 1 / 4 / 4' },
      { type: 'image', label: '清晰主体', area: '2 / 2 / 4 / 4' }
    ]
  },

  // ==========================================
  // 3. 对比图 (Comparison)
  // ==========================================
  {
    id: 'split-comparison',
    name: '优劣对比 (Before & After)',
    description: '直观展示使用前后的变化，或与竞品的差异。',
    type: ImageType.COMPARISON,
    category: '对比图',
    gridConfig: 'grid-cols-2 grid-rows-4',
    elements: [
      { type: 'text', label: '普通产品 (❌)', area: '1 / 1 / 2 / 2' },
      { type: 'text', label: '本品 (✅)', area: '1 / 2 / 2 / 3' },
      { type: 'image', label: '混乱/糟糕效果', area: '2 / 1 / 5 / 2' },
      { type: 'image', label: '整洁/完美效果', area: '2 / 2 / 5 / 3' },
    ]
  },
  {
    id: 'comp-check-x',
    name: '红叉绿勾 (Check vs Cross)',
    description: '经典的亚马逊对比风格，左侧灰暗带红叉，右侧明亮带绿勾。',
    type: ImageType.COMPARISON,
    category: '对比图',
    gridConfig: 'grid-cols-2 grid-rows-5',
    elements: [
      { type: 'icon', label: '❌ Others', area: '1 / 1 / 2 / 2' },
      { type: 'icon', label: '✅ Us', area: '1 / 2 / 2 / 3' },
      { type: 'image', label: '竞品图', area: '2 / 1 / 4 / 2' },
      { type: 'image', label: '本品图', area: '2 / 2 / 4 / 3' },
      { type: 'text', label: '痛点描述', area: '4 / 1 / 6 / 2' },
      { type: 'text', label: '优势描述', area: '4 / 2 / 6 / 3' },
    ]
  },
  {
    id: 'comp-table',
    name: '参数表对比 (Spec Table)',
    description: '硬核参数列表对比，用数据证明优势。',
    type: ImageType.COMPARISON,
    category: '对比图',
    gridConfig: 'grid-cols-3 grid-rows-4',
    elements: [
      { type: 'text', label: 'Features', area: '1 / 1 / 2 / 2' },
      { type: 'text', label: 'Others', area: '1 / 2 / 2 / 3' },
      { type: 'text', label: 'Us', area: '1 / 3 / 2 / 4' },
      { type: 'text', label: 'Item 1', area: '2 / 1 / 3 / 2' },
      { type: 'icon', label: '❌', area: '2 / 2 / 3 / 3' },
      { type: 'icon', label: '✅', area: '2 / 3 / 3 / 4' },
      { type: 'text', label: 'Item 2', area: '3 / 1 / 4 / 2' },
      { type: 'icon', label: '❌', area: '3 / 2 / 4 / 3' },
      { type: 'icon', label: '✅', area: '3 / 3 / 4 / 4' },
    ]
  },
  {
    id: 'comp-diagonal',
    name: '对角线分割 (Diagonal Split)',
    description: '极具动感的对角线分割，适合展示两种状态（如白天/黑夜）。',
    type: ImageType.COMPARISON,
    category: '对比图',
    gridConfig: 'grid-cols-2 grid-rows-2',
    elements: [
      { type: 'image', label: '状态 A', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: '状态 B', area: '2 / 2 / 3 / 3' }
    ]
  },
  {
    id: 'comp-pain-gain',
    name: '痛点与爽点 (Pain vs Gain)',
    description: '上部展示生活痛点（黑白），下部展示产品解决后的爽点（彩色）。',
    type: ImageType.COMPARISON,
    category: '对比图',
    gridConfig: 'grid-cols-1 grid-rows-2',
    elements: [
      { type: 'image', label: '痛点场景 (黑白)', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: '解决场景 (彩色)', area: '2 / 1 / 3 / 2' }
    ]
  },
  {
    id: 'comp-competitors',
    name: '竞品PK (Vs Competitors)',
    description: '中间是本品，两边是竞品 A 和 B，突显本品全面领先。',
    type: ImageType.COMPARISON,
    category: '对比图',
    gridConfig: 'grid-cols-3 grid-rows-3',
    elements: [
      { type: 'text', label: 'Competitor A', area: '1 / 1 / 2 / 2' },
      { type: 'text', label: 'Competitor B', area: '1 / 3 / 2 / 4' },
      { type: 'image', label: '竞品A', area: '2 / 1 / 3 / 2' },
      { type: 'image', label: '本品 (Winner)', area: '1 / 2 / 4 / 3' },
      { type: 'image', label: '竞品B', area: '2 / 3 / 3 / 4' }
    ]
  },

  // ==========================================
  // 4. 细节图 (Closeup)
  // ==========================================
  {
    id: 'macro-zoom',
    name: '放大镜特效 (Zoom Lens)',
    description: '通过圆形放大镜展示材质纹理或微小细节。',
    type: ImageType.CLOSEUP,
    category: '细节图',
    gridConfig: 'grid-cols-2 grid-rows-2',
    elements: [
      { type: 'image', label: '产品全貌', area: '1 / 1 / 3 / 2' },
      { type: 'image', label: '细节放大 A', area: '1 / 2 / 2 / 3' },
      { type: 'image', label: '细节放大 B', area: '2 / 2 / 3 / 3' },
    ]
  },
  {
    id: 'detail-callout-4',
    name: '四点引线 (4-Point Callout)',
    description: '产品居中，向四个角落引出线条说明核心技术点。',
    type: ImageType.CLOSEUP,
    category: '细节图',
    gridConfig: 'grid-cols-3 grid-rows-3',
    elements: [
      { type: 'text', label: '技术点 1', area: '1 / 1 / 2 / 2' },
      { type: 'text', label: '技术点 2', area: '1 / 3 / 2 / 4' },
      { type: 'image', label: '产品主体', area: '2 / 2 / 3 / 3' },
      { type: 'text', label: '技术点 3', area: '3 / 1 / 4 / 2' },
      { type: 'text', label: '技术点 4', area: '3 / 3 / 4 / 4' },
    ]
  },
  {
    id: 'detail-texture',
    name: '材质分割 (Texture Split)',
    description: '左侧展示产品，右侧展示极度放大的材质纹理（如皮革/金属拉丝）。',
    type: ImageType.CLOSEUP,
    category: '细节图',
    gridConfig: 'grid-cols-2 grid-rows-1',
    elements: [
      { type: 'image', label: '产品整体', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: '材质微距纹理', area: '1 / 2 / 2 / 3' }
    ]
  },
  {
    id: 'detail-internal',
    name: '内部透视 (Internal View)',
    description: '半透明外壳或切面图，展示内部电机/芯片结构。',
    type: ImageType.CLOSEUP,
    category: '细节图',
    gridConfig: 'grid-cols-1 grid-rows-1',
    elements: [
      { type: 'image', label: '透视/切面展示', area: '1 / 1 / 2 / 2' }
    ]
  },
  {
    id: 'detail-triple',
    name: '三连圆图 (Triple Circle)',
    description: '主图下方排列三个圆形特写，展示不同角度的做工。',
    type: ImageType.CLOSEUP,
    category: '细节图',
    gridConfig: 'grid-cols-3 grid-rows-4',
    elements: [
      { type: 'image', label: '产品大图', area: '1 / 1 / 3 / 4' },
      { type: 'image', label: '特写1', area: '3 / 1 / 4 / 2' },
      { type: 'image', label: '特写2', area: '3 / 2 / 4 / 3' },
      { type: 'image', label: '特写3', area: '3 / 3 / 4 / 4' }
    ]
  },
  {
    id: 'detail-side',
    name: '侧面特写 (Side Profile)',
    description: '强调产品的超薄侧面或流线型设计。',
    type: ImageType.CLOSEUP,
    category: '细节图',
    gridConfig: 'grid-cols-2 grid-rows-1',
    elements: [
      { type: 'image', label: '正面', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: '侧面特写', area: '1 / 2 / 2 / 3' }
    ]
  },

  // ==========================================
  // 5. 尺寸图 (Size Chart)
  // ==========================================
  {
    id: 'size-chart',
    name: '尺寸详情 (Dimension Spec)',
    description: '清晰标注长宽高，避免尺寸不符导致的差评。',
    type: ImageType.SIZE_CHART,
    category: '尺寸图',
    gridConfig: 'grid-cols-4 grid-rows-4',
    elements: [
      { type: 'icon', label: '高度', area: '1 / 1 / 4 / 2' },
      { type: 'image', label: '产品正视图', area: '1 / 2 / 4 / 4' },
      { type: 'icon', label: '宽度', area: '4 / 2 / 5 / 4' },
    ]
  },
  {
    id: 'size-ref-object',
    name: '参照物对比 (Reference)',
    description: '与常见物品（手机、硬币、信用卡）对比，直观感知大小。',
    type: ImageType.SIZE_CHART,
    category: '尺寸图',
    gridConfig: 'grid-cols-2 grid-rows-1',
    elements: [
      { type: 'image', label: '产品', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: '参照物(手机/可乐)', area: '1 / 2 / 2 / 3' }
    ]
  },
  {
    id: 'size-human',
    name: '模特比例 (Human Scale)',
    description: '产品在人体旁的比例，或人手持握的效果。',
    type: ImageType.SIZE_CHART,
    category: '尺寸图',
    gridConfig: 'grid-cols-3 grid-rows-1',
    elements: [
      { type: 'image', label: '人体/模特剪影', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: '产品比例展示', area: '1 / 2 / 2 / 4' }
    ]
  },
  {
    id: 'size-3d-box',
    name: '3D长宽高 (3D Dimensions)',
    description: '在3D视角的产品图上标注长、宽、高箭头。',
    type: ImageType.SIZE_CHART,
    category: '尺寸图',
    gridConfig: 'grid-cols-1 grid-rows-1',
    elements: [
      { type: 'image', label: '3D产品', area: '1 / 1 / 2 / 2' },
    ]
  },
  {
    id: 'size-table',
    name: '规格表 (Spec Table)',
    description: '左图右表，详细列出重量、容量、材质等参数。',
    type: ImageType.SIZE_CHART,
    category: '尺寸图',
    gridConfig: 'grid-cols-2 grid-rows-3',
    elements: [
      { type: 'image', label: '产品图', area: '1 / 1 / 4 / 2' },
      { type: 'text', label: '尺寸参数', area: '1 / 2 / 2 / 3' },
      { type: 'text', label: '重量参数', area: '2 / 2 / 3 / 3' },
      { type: 'text', label: '材质参数', area: '3 / 2 / 4 / 3' }
    ]
  },
  {
    id: 'size-fit',
    name: '适用性检查 (Fit Check)',
    description: '展示产品能否放入口袋、车厢或抽屉，强调便携性。',
    type: ImageType.SIZE_CHART,
    category: '尺寸图',
    gridConfig: 'grid-cols-2 grid-rows-2',
    elements: [
      { type: 'image', label: '产品', area: '1 / 1 / 3 / 2' },
      { type: 'image', label: '放入背包 ✅', area: '1 / 2 / 2 / 3' },
      { type: 'image', label: '放入车杯架 ✅', area: '2 / 2 / 3 / 3' }
    ]
  },

  // ==========================================
  // 6. 步骤图 (Step Guide)
  // ==========================================
  {
    id: 'step-guide',
    name: '三步指南 (3-Step Guide)',
    description: '傻瓜式操作教程，降低使用门槛。',
    type: ImageType.INFOGRAPHIC,
    category: '步骤图',
    gridConfig: 'grid-cols-3 grid-rows-2',
    elements: [
      { type: 'image', label: 'Step 1', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: 'Step 2', area: '1 / 2 / 2 / 3' },
      { type: 'image', label: 'Step 3', area: '1 / 3 / 2 / 4' },
      { type: 'text', label: 'Desc 1', area: '2 / 1 / 3 / 2' },
      { type: 'text', label: 'Desc 2', area: '2 / 2 / 3 / 3' },
      { type: 'text', label: 'Desc 3', area: '2 / 3 / 3 / 4' },
    ]
  },
  {
    id: 'step-horiz-4',
    name: '横向四步 (4-Step Horizontal)',
    description: '更详细的四步操作流程，适合复杂产品。',
    type: ImageType.INFOGRAPHIC,
    category: '步骤图',
    gridConfig: 'grid-cols-4 grid-rows-2',
    elements: [
      { type: 'image', label: '1', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: '2', area: '1 / 2 / 2 / 3' },
      { type: 'image', label: '3', area: '1 / 3 / 2 / 4' },
      { type: 'image', label: '4', area: '1 / 4 / 2 / 5' },
      { type: 'text', label: 'Text', area: '2 / 1 / 3 / 5' }
    ]
  },
  {
    id: 'step-vert-3',
    name: '纵向三步 (Vertical Flow)',
    description: '从上到下的流程展示，适合手机端长图阅读。',
    type: ImageType.INFOGRAPHIC,
    category: '步骤图',
    gridConfig: 'grid-cols-2 grid-rows-3',
    elements: [
      { type: 'image', label: 'Step 1', area: '1 / 1 / 2 / 2' },
      { type: 'text', label: '说明 1', area: '1 / 2 / 2 / 3' },
      { type: 'image', label: 'Step 2', area: '2 / 1 / 3 / 2' },
      { type: 'text', label: '说明 2', area: '2 / 2 / 3 / 3' },
      { type: 'image', label: 'Step 3', area: '3 / 1 / 4 / 2' },
      { type: 'text', label: '说明 3', area: '3 / 2 / 4 / 3' }
    ]
  },
  {
    id: 'step-grid',
    name: '田字格 (2x2 Grid)',
    description: '四步流程，田字格排列，空间利用率高。',
    type: ImageType.INFOGRAPHIC,
    category: '步骤图',
    gridConfig: 'grid-cols-2 grid-rows-2',
    elements: [
      { type: 'image', label: 'Step 1', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: 'Step 2', area: '1 / 2 / 2 / 3' },
      { type: 'image', label: 'Step 3', area: '2 / 1 / 3 / 2' },
      { type: 'image', label: 'Step 4', area: '2 / 2 / 3 / 3' }
    ]
  },
  {
    id: 'step-cycle',
    name: '循环流程 (Cycle)',
    description: '展示可循环使用的过程（如：清洗->晾干->复用）。',
    type: ImageType.INFOGRAPHIC,
    category: '步骤图',
    gridConfig: 'grid-cols-3 grid-rows-2',
    elements: [
      { type: 'image', label: '使用', area: '1 / 2 / 2 / 3' },
      { type: 'image', label: '清洗', area: '2 / 3 / 3 / 4' },
      { type: 'image', label: '复用', area: '2 / 1 / 3 / 2' },
      { type: 'icon', label: '♻️', area: '2 / 2 / 3 / 3' }
    ]
  },
  {
    id: 'step-timeline',
    name: '时间轴 (Timeline)',
    description: '展示产品使用一段时间后的效果变化（Day 1 -> Day 30）。',
    type: ImageType.INFOGRAPHIC,
    category: '步骤图',
    gridConfig: 'grid-cols-3 grid-rows-2',
    elements: [
      { type: 'image', label: 'Day 1', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: 'Day 14', area: '1 / 2 / 2 / 3' },
      { type: 'image', label: 'Day 30', area: '1 / 3 / 2 / 4' },
      { type: 'text', label: 'Progress bar', area: '2 / 1 / 3 / 4' }
    ]
  },

  // ==========================================
  // 7. 爆炸图 (Exploded View)
  // ==========================================
  {
    id: 'exploded-view',
    name: '经典爆炸图 (Classic Exploded)',
    description: '拆解内部结构，展示硬核技术和做工，建立信任感。',
    type: ImageType.INFOGRAPHIC,
    category: '爆炸图',
    gridConfig: 'grid-cols-3 grid-rows-3',
    elements: [
      { type: 'text', label: '组件A', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: '爆炸主体', area: '1 / 2 / 4 / 3' },
      { type: 'text', label: '组件B', area: '2 / 3 / 3 / 4' },
      { type: 'text', label: '组件C', area: '3 / 1 / 4 / 2' },
    ]
  },
  {
    id: 'explode-stack',
    name: '垂直堆叠 (Vertical Stack)',
    description: '针对床垫、滤芯等层状产品，垂直展示每一层的材质。',
    type: ImageType.INFOGRAPHIC,
    category: '爆炸图',
    gridConfig: 'grid-cols-2 grid-rows-4',
    elements: [
      { type: 'image', label: 'Layer 1', area: '1 / 1 / 2 / 2' },
      { type: 'text', label: '表层说明', area: '1 / 2 / 2 / 3' },
      { type: 'image', label: 'Layer 2', area: '2 / 1 / 3 / 2' },
      { type: 'text', label: '核心层说明', area: '2 / 2 / 3 / 3' },
      { type: 'image', label: 'Layer 3', area: '3 / 1 / 4 / 2' },
      { type: 'text', label: '底层说明', area: '3 / 2 / 4 / 3' }
    ]
  },
  {
    id: 'explode-diag',
    name: '对角线发散 (Diagonal)',
    description: '零件向对角线方向飞出，视觉冲击力强。',
    type: ImageType.INFOGRAPHIC,
    category: '爆炸图',
    gridConfig: 'grid-cols-3 grid-rows-3',
    elements: [
      { type: 'image', label: '主体', area: '2 / 2 / 3 / 3' },
      { type: 'image', label: '零件1', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: '零件2', area: '3 / 3 / 4 / 4' }
    ]
  },
  {
    id: 'explode-parts',
    name: '零件网格 (Parts Grid)',
    description: '左侧展示完整产品，右侧网格罗列所有核心零部件。',
    type: ImageType.INFOGRAPHIC,
    category: '爆炸图',
    gridConfig: 'grid-cols-2 grid-rows-2',
    elements: [
      { type: 'image', label: '完整产品', area: '1 / 1 / 3 / 2' },
      { type: 'image', label: '核心电机', area: '1 / 2 / 2 / 3' },
      { type: 'image', label: '精密轴承', area: '2 / 2 / 3 / 3' }
    ]
  },
  {
    id: 'explode-core',
    name: '核心特写 (Core Highlight)',
    description: '仅将最核心的部件（如芯片、电池）“炸”出来放大展示。',
    type: ImageType.INFOGRAPHIC,
    category: '爆炸图',
    gridConfig: 'grid-cols-1 grid-rows-1',
    elements: [
      { type: 'image', label: '产品主体', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: '核心部件放大', area: '1 / 1 / 2 / 2', } // Overlay conceptually
    ]
  },
  {
    id: 'explode-ingredients',
    name: '成分飞溅 (Ingredients)',
    description: '针对液体/护肤品，展示成分像爆炸一样飞溅出来的效果。',
    type: ImageType.INFOGRAPHIC,
    category: '爆炸图',
    gridConfig: 'grid-cols-3 grid-rows-3',
    elements: [
      { type: 'image', label: '瓶身', area: '2 / 2 / 3 / 3' },
      { type: 'icon', label: '成分A', area: '1 / 1 / 2 / 2' },
      { type: 'icon', label: '成分B', area: '1 / 3 / 2 / 4' },
      { type: 'icon', label: '成分C', area: '3 / 2 / 4 / 3' }
    ]
  },

  // ==========================================
  // 8. 通用信息图 (General Infographic)
  // ==========================================
  {
    id: 'info-left',
    name: 'F型阅读 (F-Pattern)',
    description: '符合网页浏览习惯，左文右图，视线顺畅自然。',
    type: ImageType.INFOGRAPHIC,
    category: '通用信息图',
    gridConfig: 'grid-cols-3 grid-rows-4',
    elements: [
      { type: 'text', label: 'H1 Title', area: '1 / 1 / 2 / 2' },
      { type: 'text', label: 'Point 1', area: '2 / 1 / 3 / 2' },
      { type: 'text', label: 'Point 2', area: '3 / 1 / 4 / 2' },
      { type: 'image', label: 'Product', area: '1 / 2 / 5 / 4' },
    ]
  },
  {
    id: 'bento-grid',
    name: '便当盒 (Bento Grid)',
    description: '源自苹果/Web设计，模块化展示多个卖点，现代感强。',
    type: ImageType.INFOGRAPHIC,
    category: '通用信息图',
    gridConfig: 'grid-cols-2 grid-rows-2',
    elements: [
      { type: 'image', label: 'Feature Image', area: '1 / 1 / 2 / 2' },
      { type: 'text', label: 'Data', area: '1 / 2 / 2 / 3' },
      { type: 'text', label: 'Material', area: '2 / 1 / 3 / 2' },
      { type: 'image', label: 'Scene', area: '2 / 2 / 3 / 3' },
    ]
  },
  {
    id: 'info-checklist',
    name: '清单模式 (Checklist)',
    description: '背景为产品图，前景叠加勾选清单，强调多功能。',
    type: ImageType.INFOGRAPHIC,
    category: '通用信息图',
    gridConfig: 'grid-cols-2 grid-rows-4',
    elements: [
      { type: 'image', label: 'Background Product', area: '1 / 1 / 5 / 3' },
      { type: 'text', label: '✅ Feature 1', area: '2 / 2 / 3 / 3' },
      { type: 'text', label: '✅ Feature 2', area: '3 / 2 / 4 / 3' },
      { type: 'text', label: '✅ Feature 3', area: '4 / 2 / 5 / 3' }
    ]
  },
  {
    id: 'info-stat',
    name: '大数字 (Big Stat)',
    description: '用巨大的数字（如 99%）吸引眼球，强调性能提升。',
    type: ImageType.INFOGRAPHIC,
    category: '通用信息图',
    gridConfig: 'grid-cols-2 grid-rows-2',
    elements: [
      { type: 'image', label: 'Product', area: '1 / 2 / 3 / 3' },
      { type: 'text', label: '50% FASTER', area: '1 / 1 / 3 / 2' }
    ]
  },
  {
    id: 'info-radial',
    name: '放射布局 (Radial Hub)',
    description: '产品居中，图标和卖点呈放射状围绕，适合全能型产品。',
    type: ImageType.INFOGRAPHIC,
    category: '通用信息图',
    gridConfig: 'grid-cols-3 grid-rows-3',
    elements: [
      { type: 'image', label: 'HUB', area: '2 / 2 / 3 / 3' },
      { type: 'icon', label: 'Icon 1', area: '1 / 2 / 2 / 3' },
      { type: 'icon', label: 'Icon 2', area: '2 / 3 / 3 / 4' },
      { type: 'icon', label: 'Icon 3', area: '3 / 2 / 4 / 3' },
      { type: 'icon', label: 'Icon 4', area: '2 / 1 / 3 / 2' }
    ]
  },
  {
    id: 'info-review',
    name: '好评卡片 (Review Card)',
    description: '展示五星好评和真实用户评价，建立信任。',
    type: ImageType.INFOGRAPHIC,
    category: '通用信息图',
    gridConfig: 'grid-cols-1 grid-rows-3',
    elements: [
      { type: 'image', label: 'Product', area: '1 / 1 / 3 / 2' },
      { type: 'text', label: '⭐⭐⭐⭐⭐ "Best purchase ever!"', area: '3 / 1 / 4 / 2' }
    ]
  },
  {
    id: 'info-badges',
    name: '底部图标栏 (Icon Row)',
    description: '上方展示大图，底部排列一行功能图标。',
    type: ImageType.INFOGRAPHIC,
    category: '通用信息图',
    gridConfig: 'grid-cols-4 grid-rows-4',
    elements: [
      { type: 'image', label: 'Product Image', area: '1 / 1 / 4 / 5' },
      { type: 'icon', label: 'A', area: '4 / 1 / 5 / 2' },
      { type: 'icon', label: 'B', area: '4 / 2 / 5 / 3' },
      { type: 'icon', label: 'C', area: '4 / 3 / 5 / 4' },
      { type: 'icon', label: 'D', area: '4 / 4 / 5 / 5' }
    ]
  },
  {
    id: 'z-pattern',
    name: 'Z型动线 (Z-Pattern)',
    description: '引导视线 Z 字移动，适合展示多个维度的特点。',
    type: ImageType.INFOGRAPHIC,
    category: '通用信息图',
    gridConfig: 'grid-cols-2 grid-rows-2',
    elements: [
      { type: 'text', label: '卖点 1', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: '展示图 1', area: '1 / 2 / 2 / 3' },
      { type: 'image', label: '展示图 2', area: '2 / 1 / 3 / 2' },
      { type: 'text', label: '卖点 2', area: '2 / 2 / 3 / 3' }
    ]
  },

  // ==========================================
  // 9. 变体图 (Variation)
  // ==========================================
  {
    id: 'var-grid-4',
    name: '四色矩阵 (4-Color Grid)',
    description: '展示四种不同颜色的产品，适合多色可选SKU。',
    type: ImageType.VARIATION,
    category: '多变体',
    gridConfig: 'grid-cols-2 grid-rows-2',
    elements: [
      { type: 'image', label: 'Color A', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: 'Color B', area: '1 / 2 / 2 / 3' },
      { type: 'image', label: 'Color C', area: '2 / 1 / 3 / 2' },
      { type: 'image', label: 'Color D', area: '2 / 2 / 3 / 3' }
    ]
  },
  {
    id: 'var-row-3',
    name: '并排陈列 (Row of 3)',
    description: '三个变体一字排开，展示系列感。',
    type: ImageType.VARIATION,
    category: '多变体',
    gridConfig: 'grid-cols-3 grid-rows-1',
    elements: [
      { type: 'image', label: 'Variation 1', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: 'Variation 2', area: '1 / 2 / 2 / 3' },
      { type: 'image', label: 'Variation 3', area: '1 / 3 / 2 / 4' }
    ]
  },
  {
    id: 'var-main-swatch',
    name: '主图+色卡 (Main + Swatches)',
    description: '展示一个主推款，下方/侧边列出其他颜色选项。',
    type: ImageType.VARIATION,
    category: '多变体',
    gridConfig: 'grid-cols-4 grid-rows-4',
    elements: [
      { type: 'image', label: 'Main Variant', area: '1 / 1 / 4 / 5' },
      { type: 'icon', label: 'Color 1', area: '4 / 1 / 5 / 2' },
      { type: 'icon', label: 'Color 2', area: '4 / 2 / 5 / 3' },
      { type: 'icon', label: 'Color 3', area: '4 / 3 / 5 / 4' },
      { type: 'icon', label: 'Color 4', area: '4 / 4 / 5 / 5' }
    ]
  },
  {
    id: 'var-fan',
    name: '扇形展开 (Fan Deck)',
    description: '像扇子一样展开产品（如手机壳、T恤），体现丰富度。',
    type: ImageType.VARIATION,
    category: '多变体',
    gridConfig: 'grid-cols-1 grid-rows-1',
    elements: [
      { type: 'image', label: 'Fanned Products', area: '1 / 1 / 2 / 2' }
    ]
  },
  {
    id: 'var-stack',
    name: '垂直堆叠 (Vertical Stack)',
    description: '折叠或堆叠展示（如毛巾、碗盘），体现收纳性或材质。',
    type: ImageType.VARIATION,
    category: '多变体',
    gridConfig: 'grid-cols-1 grid-rows-3',
    elements: [
      { type: 'image', label: 'Top Item', area: '1 / 1 / 2 / 2' },
      { type: 'image', label: 'Middle Item', area: '2 / 1 / 3 / 2' },
      { type: 'image', label: 'Bottom Item', area: '3 / 1 / 4 / 2' }
    ]
  }
];
