# 时间不多了 · Godot 迁移原型

使用 Godot 4.7.2 stable 打开 project.godot 并运行。渲染器为 Compatibility，网页使用单线程导出。

本阶段实现四号泊位简化关卡、键鼠和触屏第一人称控制、射击命中、敌人追击与绕障、攻击前摇、三处中继、八分钟倒计时、撤离和重试。角色为临时几何模型，精细资产、骨骼动画、音效及其余地图仍待迁移。

## 导出

安装匹配版本的 Web 导出模板后执行：

```sh
godot --headless --path godot --export-release Web /absolute/path/index.html
```

通过 HTTP 服务访问导出目录。网页需要 WebGL 2。真实手机性能尚未验证。

## 素材

当前模型由本工程生成。界面字体为 Noto Sans CJK 子集，许可证见 assets/FONT-LICENSE。
