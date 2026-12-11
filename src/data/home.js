// Localized home-page copy; bibliographic records remain in site.js.
export const STEPS_PER_PHASE = 4;
export const PHASE_COUNT = 8;
export const TOTAL_STEPS = STEPS_PER_PHASE * PHASE_COUNT;
export const tracks = [
  {
    id: 'A', color: 'coral', title: 'Image enhancement', zh: '图像增强', label: 'DRWKV',
    copy: 'Recover fine structures in low-light imagery by separating illumination from edge cues. Combine spatial continuity and spectral information to improve visibility while preserving sharp boundaries and natural appearance.',
    copyZh: '在低光照场景下，通过光照与边缘结构的解耦恢复细微结构，并结合空间连续性与频谱信息，在提升可见性的同时保留关键边缘和图像自然度。',
    focus: ['low-light imagery', 'fine structures', 'edge cues', 'sharp boundaries', 'illumination', 'visibility', 'spectral information', 'natural appearance'], focusZh: ['低光照场景', '细微结构', '边缘结构', '关键边缘', '光照与边缘结构', '可见性', '频谱信息', '图像自然度'],
    stage: ['Low-light input', 'Detail cues', 'Edge response', 'Edge refinement', 'Illumination map', 'Exposure balance', 'Detail recovery', 'Enhanced'], stageZh: ['低光输入', '细节线索', '边缘响应', '边缘细化', '光照分布', '曝光平衡', '细节恢复', '增强示意'],
    criteria: ['Structure', 'Visibility'], criteriaZh: ['结构保持', '可见性'],
  },
  {
    id: 'B', color: 'teal', title: 'Multi-scale features', zh: '多尺度特征', label: 'MGDFIS',
    copy: 'Integrate multi-scale features and global context for small-object detection. Exchange information across scales to preserve weak local details, suppress background clutter, and strengthen discriminative representations.',
    copyZh: '面向小目标检测，结合多尺度特征与全局上下文，在跨尺度信息交互中保留微弱的局部细节、减少复杂背景干扰，提升特征表征的辨识能力。',
    focus: ['local details', 'multi-scale features', 'weak local details', 'across scales', 'global context', 'global context', 'Exchange information across scales', 'discriminative representations'], focusZh: ['局部细节', '多尺度特征', '微弱的局部细节', '跨尺度', '上下文', '全局上下文', '跨尺度信息交互', '表征的辨识能力'],
    stage: ['Local cues', 'Fine scale', 'Spatial detail', 'Mid-scale', 'Context expansion', 'Global view', 'Cross-scale fusion', 'Fused'], stageZh: ['局部线索', '精细尺度', '空间细节', '中尺度', '上下文扩展', '全局视野', '跨尺度融合', '融合示意'],
    criteria: ['Detail', 'Context'], criteriaZh: ['局部细节', '全局信息'],
  },
  {
    id: 'C', color: 'violet', title: 'Collaborative vision', zh: '协同视觉', label: 'CollabOD',
    copy: 'Explore collaborative learning across complementary visual backbones. Align feature streams before aggregation, integrating structural details and semantic information across scales to support accurate and efficient localization.',
    copyZh: '探索多骨干视觉特征的协同学习，在特征聚合之前对齐互补路径，并通过跨尺度信息交互强化结构细节与语义表征，兼顾定位精度和计算效率。',
    focus: ['visual backbones', 'feature streams', 'complementary', 'Align feature streams', 'semantic information', 'structural details', 'aggregation', 'accurate and efficient localization'], focusZh: ['多骨干视觉特征', '互补路径', '互补', '对齐互补路径', '语义表征', '结构细节', '特征聚合', '定位精度和计算效率'],
    stage: ['Path A', 'Path B', 'Complementary cues', 'Spatial alignment', 'Shared features', 'Feature weighting', 'Aggregation', 'Unified'], stageZh: ['分支 A', '分支 B', '互补线索', '空间对齐', '共享特征', '特征加权', '特征聚合', '统一表征'],
    criteria: ['Alignment', 'Complementarity'], criteriaZh: ['对齐', '特征互补'],
  },
  {
    id: 'D', color: 'ochre', title: 'Efficient vision-language', zh: '高效视觉语言', label: 'Research interest',
    copy: 'Explore vision-language models on resource-constrained devices, with an emphasis on efficient visual encoding, token compression, and cross-modal alignment. Preserve essential visual semantics within a limited compute budget.',
    copyZh: '探索资源受限设备上的视觉语言模型，研究高效视觉编码、Token 压缩与跨模态特征对齐，在有限计算预算下保留关键视觉语义，构建紧凑且易于部署的表征。',
    focus: ['vision-language models', 'visual encoding', 'efficient visual encoding', 'cross-modal alignment', 'token compression', 'essential visual semantics', 'limited compute budget', 'resource-constrained devices'], focusZh: ['视觉语言模型', '视觉编码', '高效视觉编码', '跨模态特征对齐', 'Token 压缩', '关键视觉语义', '有限计算预算', '紧凑且易于部署的表征'],
    stage: ['Visual patches', 'Patch grouping', 'Embedding', 'Semantic context', 'Compression', 'Sparse features', 'Compact embedding', 'Representation'], stageZh: ['视觉块', '图块分组', '特征嵌入', '语义上下文', '特征压缩', '稀疏特征', '紧凑嵌入', '表征示意'],
    criteria: ['Compactness', 'Visual context'], criteriaZh: ['紧凑性', '视觉上下文'],
  },
];

const affiliationZh = '交控航空科技（深圳）有限公司';

export const homeCopy = {
  affiliationZh,
  bioZh: '我于 2026 年 3 月获得沈阳理工大学硕士学位，并于 2026 年 4 月加入交控航空科技（深圳）有限公司，担任算法工程师。我的工作聚焦于面向实际应用的计算机视觉算法。',
  interestsZh: ['计算机视觉', '图像处理与增强', '无人机小目标检测', '视觉语言模型（VLM）', '端侧视觉语言模型'],
  researchZh: [
    { title: '多尺度特征表征', description: '研究保留微弱局部信息、融合更广泛上下文的特征融合架构，以改善航拍图像中小目标的表征。' },
    { title: '协同特征学习', description: '探索在融合前对异构特征流进行显式对齐的多路径、多骨干架构。' },
  ],
  newsZh: [
    '受邀担任 ICIC 2027 程序委员会委员，欢迎交流！',
    'MGDFIS 在 arXiv 发布了更新版本。',
    'CollabOD 预印本在 arXiv 更新。',
    'DRWKV 在 WACV 2026 进行了报告。',
  ],
};
