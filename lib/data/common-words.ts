// The most common Mandarin words with a short, plain English meaning. "Say it" uses them, so most words get their meaning at once,
// without any question to the AI. NEEDS A NATIVE SPEAKER TO CHECK.
// The Chinese text is hidden: it is only the key to find a word. Never render it.
// One word on each line, or several with ";" between them. When a word has several meanings, the two most common ones.

const LIST = `
是=is, to be; 不是=is not; 有=to have, there is; 没有=not have, there is no; 没=not, did not; 不=not, no; 去=to go; 来=to come; 到=to arrive, to; 走=to walk, to leave; 跑=to run
在=at, to be in; 做=to do, to make; 说=to say, to speak; 说话=to talk; 讲=to speak, to tell; 看=to look, to read; 看见=to see; 看到=to see; 听=to listen; 听见=to hear; 听到=to hear; 听懂=to understand (by ear)
读=to read; 写=to write; 吃=to eat; 喝=to drink; 睡觉=to sleep; 睡=to sleep; 起床=to get up; 坐=to sit, to take (a bus); 站=to stand, station; 开=to open, to drive; 关=to close; 买=to buy; 卖=to sell
给=to give, for; 拿=to take, to hold; 找=to look for; 找到=to find; 用=to use; 要=to want, will; 想=to want, to think; 想要=to want; 喜欢=to like; 爱=to love; 需要=to need; 觉得=to feel, to think; 认为=to think
知道=to know; 认识=to know (a person); 懂=to understand; 明白=to understand; 了解=to understand, to know; 记得=to remember; 记住=to remember; 忘记=to forget; 忘=to forget; 忘了=forgot; 学=to learn; 学习=to study; 练习=to practise; 复习=to review
教=to teach; 问=to ask; 回答=to answer; 告诉=to tell; 帮=to help; 帮助=to help; 帮忙=to help; 叫=to be called, to call; 会=can, will; 能=can, able to; 可以=can, may; 可能=maybe, possible; 应该=should; 必须=must; 得=must, how it is done
开始=to start; 完=to finish; 完成=to finish; 结束=to end; 等=to wait; 休息=to rest; 工作=work, to work; 上班=to go to work; 下班=to finish work; 上课=to have class; 下课=class is over; 玩=to play; 笑=to laugh; 哭=to cry; 唱歌=to sing; 跳舞=to dance; 跳=to jump; 跳过=to skip
打=to hit, to play; 打电话=to phone; 见=to see, to meet; 见面=to meet; 住=to live (in a place); 回=to go back; 回家=to go home; 进=to enter; 出=to go out; 出去=to go out; 过=to pass, did before; 进来=to come in; 送=to give, to send; 带=to bring; 穿=to wear; 洗=to wash
满足=to satisfy, satisfied; 希望=to hope, hope; 相信=to believe; 谢谢=thank you; 感谢=to thank; 对不起=sorry; 没关系=no problem; 没事=it is nothing; 没问题=no problem; 不客气=you are welcome; 不好意思=excuse me, sorry; 再见=goodbye; 拜拜=bye; 请=please; 请问=excuse me, may I ask; 欢迎=welcome
你好=hello; 您好=hello (polite); 大家好=hello everybody; 喂=hello (on the phone); 早上好=good morning; 早安=good morning; 早=early, morning; 下午好=good afternoon; 晚上好=good evening; 晚安=good night; 好久不见=long time no see; 加油=keep going; 恭喜=congratulations; 辛苦=hard work; 当然=of course; 好的=OK
我=I, me; 你=you; 您=you (polite); 他=he, him; 她=she, her; 它=it; 我们=we, us; 咱们=we (you and I); 你们=you (many people); 他们=they; 她们=they (women); 自己=oneself; 大家=everybody; 别人=other people; 人=person, people; 谁=who
这=this; 那=that; 这个=this one; 那个=that one; 这些=these; 那些=those; 这里=here; 这儿=here; 那里=there; 那儿=there; 哪=which; 哪个=which one; 哪里=where; 哪儿=where; 什么=what; 怎么=how; 怎么样=how is it; 怎么办=what to do; 如何=how; 为什么=why; 多少=how much, how many; 几=how many, a few; 什么时候=when; 多久=how long
的=of; 地=ground, in this way; 了=done, now; 着=still doing; 吗=yes or no?; 么=what; 这么=so, like this; 那么=so, then; 多么=how, so; 呢=what about?; 吧=let us, right?; 啊=ah; 哦=oh; 嗯=yes, mm; 哎=hey; 把=take, do with; 被=by (passive); 和=and; 跟=with, and; 与=and, with; 或者=or; 还是=or, still; 但是=but; 可是=but; 不过=but, however; 因为=because; 所以=so; 如果=if; 虽然=although; 然后=then; 而且=and also; 就=then, just; 才=only then; 从=from; 对=correct, towards; 向=towards; 离=away from; 比=than; 为=for; 为了=in order to; 关于=about
很=very; 太=too, very; 非常=very; 真=really; 真的=really; 特别=especially; 最=most; 更=more; 比较=quite, to compare; 都=all, both; 也=also; 还=still, also; 只=only; 又=again; 再=again; 已经=already; 正在=right now (doing); 刚=just now; 刚才=just now; 马上=right away; 一直=always, straight on; 总是=always; 经常=often; 常常=often; 有时候=sometimes; 有时=sometimes; 从来=ever, always; 一起=together; 一定=certainly; 也许=maybe; 大概=about, probably; 差不多=almost; 其实=actually; 突然=suddenly; 别=do not
好=good, OK; 不好=not good; 坏=bad; 大=big; 小=small; 多=many, much; 少=few, little; 高=tall, high; 矮=short (person); 长=long; 短=short; 新=new; 旧=old (thing); 老=old; 年轻=young; 快=fast, soon; 慢=slow; 慢慢=slowly; 热=hot; 冷=cold; 贵=expensive; 便宜=cheap; 漂亮=pretty; 美丽=beautiful; 好看=nice to look at; 好吃=tasty; 好喝=nice to drink; 好听=nice to hear; 可爱=cute
高兴=happy; 开心=happy; 快乐=happy; 幸福=happy, happiness; 难过=sad; 伤心=sad; 生气=angry; 累=tired; 饿=hungry; 渴=thirsty; 饱=full (of food); 忙=busy; 有意思=interesting; 有趣=interesting; 无聊=boring; 重要=important; 容易=easy; 简单=simple; 难=difficult; 困难=difficult; 远=far; 近=near; 对了=right, by the way; 错=wrong; 错了=wrong; 一样=the same; 不同=different; 方便=convenient; 干净=clean; 安静=quiet; 健康=healthy; 聪明=clever; 努力=to work hard; 认真=serious, careful; 清楚=clear; 厉害=great, strong
今天=today; 明天=tomorrow; 昨天=yesterday; 后天=the day after tomorrow; 现在=now; 以前=before; 以后=after, later; 后来=later; 早上=morning; 上午=morning; 中午=noon; 下午=afternoon; 晚上=evening, night; 天=day, sky; 每天=every day; 星期=week; 周末=weekend; 月=month; 年=year; 今年=this year; 明年=next year; 去年=last year; 时间=time; 时候=time, moment; 小时=hour; 分钟=minute; 点=o’clock, a little; 生日=birthday
星期一=Monday; 星期二=Tuesday; 星期三=Wednesday; 星期四=Thursday; 星期五=Friday; 星期六=Saturday; 星期天=Sunday; 星期日=Sunday; 第一=first; 第二=second; 一点=a little; 一点儿=a little; 有点=a bit; 有点儿=a bit; 一些=some; 一下=for a moment; 一次=once; 一个=one, a; 半=half; 个=one, piece; 次=times; 岁=years old; 块=yuan, piece; 元=yuan; 本=copy, for books; 杯=cup, glass; 件=piece, for clothes; 张=sheet, for flat things; 种=kind, type; 遍=times
零=zero; 一=one; 二=two; 两=two; 三=three; 四=four; 五=five; 六=six; 七=seven; 八=eight; 九=nine; 十=ten; 百=hundred; 一百=one hundred; 千=thousand; 万=ten thousand
家=home, family; 家人=family; 爸爸=dad; 妈妈=mum; 父亲=father; 母亲=mother; 哥哥=older brother; 弟弟=younger brother; 姐姐=older sister; 妹妹=younger sister; 儿子=son; 女儿=daughter; 孩子=child; 爷爷=grandfather; 奶奶=grandmother; 丈夫=husband; 妻子=wife; 朋友=friend; 老师=teacher; 学生=student; 同学=classmate; 同事=workmate; 医生=doctor; 先生=Mr, husband; 小姐=Miss; 男人=man; 女人=woman; 名字=name
学校=school; 大学=university; 教室=classroom; 公司=company; 医院=hospital; 商店=shop; 超市=supermarket; 饭店=restaurant, hotel; 餐厅=restaurant; 机场=airport; 火车站=train station; 银行=bank; 房子=house; 房间=room; 厕所=toilet; 洗手间=toilet; 路=road; 城市=city; 国家=country; 世界=world; 地方=place; 上=on, up; 下=under, down; 上面=on top; 下面=below; 里=inside; 里面=inside; 外面=outside; 前面=in front; 后面=behind; 旁边=beside; 左边=left; 右边=right; 中间=middle
中国=China; 中文=Chinese (language); 汉语=Chinese (language); 普通话=Mandarin; 英语=English; 英文=English; 中国人=Chinese person; 北京=Beijing; 上海=Shanghai; 赞比亚=Zambia; 非洲=Africa; 美国=America; 英国=Britain; 字=character, word; 词=word; 句子=sentence; 声调=tone; 拼音=pinyin; 发音=pronunciation; 意思=meaning; 问题=question, problem; 语言=language; 文化=culture; 书=book; 音乐=music; 歌=song; 电影=film; 故事=story
水=water; 茶=tea; 咖啡=coffee; 牛奶=milk; 饭=meal, rice; 米饭=rice; 面条=noodles; 面包=bread; 菜=dish, vegetable; 肉=meat; 鸡蛋=egg; 鱼=fish; 水果=fruit; 苹果=apple; 早饭=breakfast; 午饭=lunch; 晚饭=dinner; 钱=money; 东西=thing; 事=matter, thing; 事情=matter, thing; 衣服=clothes; 手机=phone; 电话=telephone; 电脑=computer; 电视=television; 车=car, vehicle; 汽车=car; 公共汽车=bus; 出租车=taxi; 火车=train; 飞机=plane; 门=door; 桌子=table; 椅子=chair
天气=weather; 下雨=to rain; 太阳=sun; 猫=cat; 狗=dog; 花=flower, to spend; 树=tree; 颜色=colour; 红色=red; 白色=white; 黑色=black; 蓝色=blue; 绿色=green; 黄色=yellow; 身体=body, health; 头=head; 手=hand; 眼睛=eyes; 心=heart; 病=illness, ill; 生病=to be ill; 药=medicine; 疼=to hurt; 声音=sound, voice; 生活=life; 机会=chance; 办法=way, idea; 计划=plan; 梦想=dream; 爱好=hobby; 运动=sport; 足球=football; 旅行=to travel; 照片=photo; 小心=be careful; 注意=pay attention
`;

/** Small grammar words. Their short meaning always comes from the list above, also when the AI gives another one. */
export const GRAMMAR_WORDS = new Set([..."的了着吗么呢吧把"]);

/** Two words that can also be one word, for example "good" + "of" in "a very good teacher". When the AI writes them apart, they stay apart. */
export const MAY_BE_TWO = new Set(["还是", "好的", "对了", "真的", "一点", "有点", "不过", "就是"]);

export const COMMON_WORDS = new Map(
  LIST.split(/[;\n]/).flatMap((entry) => {
    const [word, meaning] = entry.split("=").map((part) => part.trim());
    return word && meaning ? [[word, meaning] as const] : [];
  }),
);
