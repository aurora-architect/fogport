# 时间不多了

此目录基于 odin1024/jimao 提交 d1609a299c1f3badb17635345110b35ae5ba0056。本站修改了触屏摇杆的常驻布局、独立指针捕获和复位处理；触屏开始行动时直接进入可移动状态。源码内嵌 Three.js。中文版本基于 Felix Rieseberg 的 Saltline 实验。本版本增加了末班船倒计时、中继广播、候船人、渐暗灯光，以及四号泊位、零号冷库、断电检修场三张行动地图。此游戏独立于《雾港撤离》的主游戏与存档。

- [中文版本固定提交](https://github.com/odin1024/jimao/tree/d1609a299c1f3badb17635345110b35ae5ba0056)
- [中文仓库许可证](LICENSE)
- [Saltline 浏览器版本](https://github.com/realcodebear/saltline-fable-5.2)
裂口兽的巡逻、疾驰相位和支撑期比例改编自 Murat Kamci 的 Lineworld。足掌落地锁定与肩背补偿适配了本游戏的猎犬网格。MIT 许可全文已随代码内嵌。

- [Lineworld 步态源码](https://github.com/muratkamci/Lineworld/blob/2c0334295c2330e725087c0b21e19d7997a91e08/src/character.ts)

裂口兽的实体模型现也使用上述提交的 `buildLoft`、`loftY`、`loftZ`、躯干截面与 `mkLeg` 四肢和脚掌构造。移植时调整了三角形绕序、法线、毛皮 UV、比例与步态骨架连接。原作者为 Murat Kamci，适用 MIT 许可。
