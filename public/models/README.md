# Q 版 3D 模型接入指南（许嵩店长 & 格洛米小柯基 `.glb`）

项目已为 **小店长（Q 版许嵩）** 和 **格洛米（Q 版柯基）** 同时内置了零侵入的 `.glb` 外部 3D 模型自动加载接口，并已在 `public/models/references/` 中为你生成了两张专为图生 3D 优化的纯白底手办级参考图：

- 许嵩 Q 版正面参考图：`public/models/references/vae-chibi-ref.jpg`
- 格洛米 Q 版柯基参考图：`public/models/references/gromit-corgi-ref.jpg`

## 3 分钟生成并接入 `.glb` 3D 模型步骤

1. **生成 `.glb` 3D 模型**（任选其一，无需手建 Blender）：
   - **Tripo3D（推荐）**：打开 [tripo3d.ai](https://www.tripo3d.ai/)，分别上传 `vae-chibi-ref.jpg` 和 `gromit-corgi-ref.jpg` → 生成高精度 Q 版网格与贴图 → 许嵩模型可顺手点 **Auto-Rig（自动绑骨 + Walk/Idle 动画）** → 导出为 **`.glb`**。
   - **Meshy**：打开 [meshy.ai](https://www.meshy.ai/) → Image to 3D → 上传参考图 → 导出 **`.glb`**。
   - **Blender / VRoid Studio**：也可自行精修或从 VRoid 导出标准 `.glb`（Y 轴朝上，正面朝向 `+Z`）。

2. **将导出的模型放入 `public/models/` 目录**：
   - `public/models/storekeeper.glb`（Q 版许嵩店长）
   - `public/models/gromit.glb`（Q 版格洛米小柯基）

3. **开启 `public/models/manifest.json` 对应路径**：

```json
{
  "storekeeperModel": "/models/storekeeper.glb",
  "storekeeperScale": 1.0,
  "storekeeperYOffset": 0,
  "storekeeperRotationY": 0,
  "gromitModel": "/models/gromit.glb",
  "gromitScale": 0.62,
  "gromitYOffset": 0.08,
  "gromitRotationY": 0
}
```

> **提示**：模型高度已内置自动归一化逻辑（小店长自动缩放到约 `1.28m`、格洛米自动缩放到约 `0.56m` 并自动贴齐地面/狗窝），`Scale` / `YOffset` / `RotationY` 仅用于微调（例如若导出模型正面朝 `-Z`，将对应 `RotationY` 设为 `3.1416` 即可转正）。刷新浏览器立即生效！
