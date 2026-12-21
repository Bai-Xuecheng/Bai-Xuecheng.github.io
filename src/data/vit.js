// The walkthrough is a small, intentionally schematic Vision Transformer.
export const PATCH_SIDE = 4;
export const PATCH_COUNT = PATCH_SIDE * PATCH_SIDE;
export const TOKEN_COUNT = PATCH_COUNT + 1;
export const EMBED_DIM = 8;
export const HEAD_COUNT = 4;
export const LAYER_COUNT = 4;
export const STEPS_PER_PHASE = 4;
export const phases = [
  { en:'Patchify', zh:'图像分块', detail:'Split the input into a 4 × 4 grid of image patches.', detailZh:'将输入图像划分为 4 × 4 个图像块。', color:'blue' },
  { en:'Projection', zh:'线性投影', detail:'Map each flattened patch into an illustrative 8-dimensional embedding.', detailZh:'将展平的图像块映射为示意性的 8 维嵌入。', color:'blue' },
  { en:'Position + CLS', zh:'位置编码', detail:'Add position information and prepend a learnable class-token placeholder.', detailZh:'加入位置编码，并在序列首部添加 CLS 标记。', color:'teal' },
  { en:'Q · K · V', zh:'Q · K · V', detail:'Normalize the sequence and form query, key and value projections.', detailZh:'对序列进行归一化，并生成查询、键和值投影。', color:'violet' },
  { en:'Self-attention', zh:'自注意力', detail:'Inspect pairwise attention across all 17 tokens in one of four heads.', detailZh:'在四个注意力头中查看 17 个 Token 之间的关联。', color:'violet' },
  { en:'Residual + MLP', zh:'残差与 MLP', detail:'Combine attention with the residual stream, then apply the feed-forward block.', detailZh:'将注意力输出与残差流结合，再经过前馈网络。', color:'violet' },
  { en:'Encoder depth', zh:'编码器堆叠', detail:'Repeat the encoder block, progressively refining the token sequence.', detailZh:'重复编码器模块，逐步更新 Token 序列。', color:'violet' },
  { en:'Representation', zh:'全局表征', detail:'Read the final CLS representation as an illustrative global image embedding.', detailZh:'读取最终 CLS 表征，作为图像全局嵌入的示意。', color:'ochre' },
];
export const TOTAL_STEPS = phases.length * STEPS_PER_PHASE;
export const tokenName = index => index === 0 ? 'CLS' : `P${String(index).padStart(2,'0')}`;
