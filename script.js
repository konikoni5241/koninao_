/* あなた専用スキンケア一式診断
 * - 外部通信なし / Cookie・localStorage・解析タグなし(回答はメモリ上だけ)
 * - 商品データは PRODUCTS、選び方のルールは pickSet() にまとめています
 */
(function () {
  'use strict';

  /* ================= 設定 ================= */
  const PHOTO_DIR = 'img/products/';   // 商品写真を置くフォルダ(ファイル名は 商品ID.webp)
  const PHOTO_EXT = '.webp';

  const DISCLAIMER = 'この診断は目安です。ニキビがひどい、痛い、跡が残りそう、肌トラブルが続く場合は皮膚科に相談してください';

  /* ================= 肌タイプ ================= */
  const BASES = {
    norm: { name: '普通肌', emb: 'emb-norm', desc: 'ベタつきもカサつきも少なめ' },
    oil:  { name: '脂性肌', emb: 'emb-oil',  desc: 'テカりやすい・ニキビが気になる' },
    dry:  { name: '乾燥肌', emb: 'emb-dry',  desc: 'つっぱる・カサつく' },
    mix:  { name: '混合肌', emb: 'emb-mix',  desc: 'Tゾーンはテカる、ほほはカサつく' },
  };

  /* ================= 質問(値 v が選び方に使われる) ================= */
  const QUESTIONS = [
    { key: 'acne', title: 'ニキビは、どれくらいできる?', hint: 'いまの状態に近いものをえらんでな。',
      coach: 'まずはニキビのこと、教えてや。',
      options: [
        { v: 0, t: 'ほとんどできない' },
        { v: 1, t: 'ときどき、1〜2個できる' },
        { v: 2, t: 'よくできる。いつも何個かある' },
        { v: 3, t: '赤く腫れる・痛い・うみがある' },
      ] },
    { key: 'concern', title: 'いちばん気になることは?', hint: '1つだけえらんでな。',
      coach: '一番の悩みに合わせて選ぶで。',
      options: [
        { v: 'acne', t: 'ニキビが増えるのがイヤ' },
        { v: 'pore', t: '毛穴・テカリが気になる' },
        { v: 'dry',  t: 'カサつき・つっぱりが気になる' },
        { v: 'mark', t: 'ニキビ跡・くすみが気になる' },
      ] },
    { key: 'rich', title: '塗ったあとの感じは、どれが好き?', hint: '保湿の重さを決めるで。',
      coach: 'ベタベタ苦手な人、多いよな。',
      options: [
        { v: 0, t: 'さっぱり! ベタつくのは絶対イヤ' },
        { v: 1, t: 'どちらかというとさっぱり' },
        { v: 2, t: 'どちらかというとしっとり' },
        { v: 3, t: 'しっとり! 乾燥するよりずっといい' },
      ] },
    { key: 'cover', title: '日焼け止めや整髪料(ワックス)は使う?', hint: 'クレンジングが必要かの目安になるで。',
      coach: '落ちにくいものを使う人は大事やで。',
      options: [
        { v: 0, t: 'どっちも使わない' },
        { v: 1, t: '日焼け止めを、ときどき使う' },
        { v: 2, t: '日焼け止めを、毎日使う(部活・外で運動)' },
        { v: 3, t: '整髪料やBBクリームなども使う' },
      ] },
    { key: 'shave', title: '髭剃りはどれくらい?', hint: 'カミソリや電動シェーバーで顔を剃る頻度。',
      coach: '剃ったあとは肌が荒れやすいんや。',
      options: [
        { v: 0, t: 'まだ剃らない' },
        { v: 1, t: 'たまに剃る' },
        { v: 2, t: 'ほぼ毎日剃る' },
        { v: 3, t: '剃ったあと、ヒリヒリ・赤くなる' },
      ] },
    { key: 'sting', title: '新しい化粧水やクリームで、ヒリヒリしたことは?', hint: '肌が弱いかどうかの目安になるで。',
      coach: 'ここ大事! 正直に答えてな。',
      options: [
        { v: 0, t: 'ない' },
        { v: 1, t: '1回だけあった' },
        { v: 2, t: 'ときどきある' },
        { v: 3, t: 'よくある。赤くなりやすい' },
      ] },
    { key: 'time', title: 'スキンケアにかけられる時間は?', hint: '朝と夜をあわせた感じでOK。',
      coach: 'あと2問や!',
      options: [
        { v: 1, t: '1分くらい。めんどくさい' },
        { v: 2, t: '3分くらい' },
        { v: 3, t: '5分くらい' },
        { v: 4, t: '10分以上かけてもいい' },
      ] },
    { key: 'budget', title: '最後! 予算はどれくらい?', hint: '1セットぶんの合計の目安。お金は親の人とも相談してな。',
      coach: 'これで最後や! 予算に合わせて絞るで。',
      options: [
        { v: 5000,  t: '〜5,000円(できるだけ安く)' },
        { v: 7500,  t: '〜7,500円(ふつう)' },
        { v: 10000, t: '〜10,000円(しっかりそろえたい)' },
      ] },
  ];

  /* ================= 商品データ =================
   * 説明は、メーカー・販売店の商品ページに載っている内容だけを使っています。
   * price は税込の目安(2026年12月ごろ・店で変わります)。
   * kind は写真がないときの仮イラストの形(pump / tube / bottle / jar / sheet / dropper)
   */
  const PRODUCTS = {
    C_MILK: { cat: 'cleanse', brand: 'キュレル', name: '潤浸保湿 乳液ケアメイク落とし', size: '200ml', price: 1650, kind: 'pump',
      desc: '乳液でメイクや汚れをふきとるタイプ。水で流さなくていいから、帰ってすぐ使える。',
      tags: ['ふきとり', '無香料', '弱酸性', 'アルコール無添加'] },
    C_GEL: { cat: 'cleanse', brand: 'キュレル', name: 'ジェルメイク落とし', size: '130g', price: 1100, kind: 'tube', med: true,
      desc: 'やわらかいジェルで、日焼け止めなどをこすらず落として水で洗い流すタイプ。べたつきやヌルつきがない。',
      tags: ['医薬部外品', '洗い流す', '無香料', '消炎剤配合'] },

    W_ACNE: { cat: 'wash', brand: 'メンズビオレ', name: '泡タイプ 薬用アクネケア洗顔', size: '150ml', price: 450, kind: 'pump', med: true,
      desc: '泡で出てくる男子向けの洗顔。肌をこすらずやさしく洗えて、薬用成分でニキビ予防。',
      tags: ['医薬部外品', 'ニキビ予防', '泡タイプ', 'メントール・アルコール無配合'] },
    W_FOAM: { cat: 'wash', brand: 'キュレル', name: '潤浸保湿 泡洗顔料', size: '150ml', price: 1760, kind: 'pump', med: true,
      desc: '肌のうるおい成分「セラミド」を守りながら洗う泡の洗顔。洗ったあとにつっぱりにくい。',
      tags: ['医薬部外品', '無香料', '弱酸性', '泡タイプ'] },
    W_SEBUM: { cat: 'wash', brand: 'キュレル', name: '皮脂トラブルケア 泡洗顔料', size: '150ml', price: 1760, kind: 'pump', med: true,
      desc: 'セラミドを守りながら、肌荒れやベタつきのもとになる余分な皮脂をしっかり落とす泡の洗顔。',
      tags: ['医薬部外品', '無香料', '弱酸性', '泡タイプ'] },
    W_BULK: { cat: 'wash', brand: 'バルクオム', name: 'THE FACE WASH', size: '100g', price: 2420, kind: 'tube',
      desc: 'クレイ(ベントナイト)入りの男性向け洗顔。余分な皮脂汚れを落としつつ、肌の水分量をキープ。泡立てネットがあると使いやすい。',
      tags: ['メンズ洗顔', 'クレイ配合'] },

    L_HATO: { cat: 'lotion', brand: 'ナチュリエ', name: 'ハトムギ化粧水', size: '500ml', price: 750, kind: 'bottle',
      desc: 'ハトムギエキス入りの、さっぱりした化粧水。大容量だからバシャバシャ使える。',
      tags: ['無香料', 'オイルフリー', '大容量', 'ノンコメドジェニックテスト済み*'] },
    L_CUREL: { cat: 'lotion', brand: 'キュレル', name: '潤浸保湿 化粧水', size: '150ml', price: 2090, kind: 'bottle', med: true,
      desc: 'うるおい成分(セラミド機能成分)入り。乾燥しやすい敏感な肌向け。しっとり具合を3つから選べる。',
      tags: ['医薬部外品', '無香料', 'アルコールフリー', '弱酸性'] },
    L_SEBUM: { cat: 'lotion', brand: 'キュレル', name: '皮脂トラブルケア 化粧水', size: '150ml', price: 2090, kind: 'bottle', med: true,
      desc: '皮脂が気になる敏感肌向けのシリーズの化粧水。さっぱりめで、肌が弱い人でも使いやすいブランド。',
      tags: ['医薬部外品', '皮脂ケア'] },
    L_BULK: { cat: 'lotion', brand: 'バルクオム', name: 'THE REPAIR LOTION(薬用化粧水)', size: '', price: 3630, kind: 'bottle', med: true,
      desc: 'ニキビ・肌荒れが気になる男性向けの、薬用(医薬部外品)の化粧水。',
      tags: ['医薬部外品', 'メンズ'] },

    M_HATO_GEL: { cat: 'moist', brand: 'ナチュリエ', name: 'ハトムギ保湿ジェル', size: '180g', price: 780, kind: 'jar',
      desc: 'みずみずしいジェル。べたつかずに、うるおいをキープ。乳液やクリームが苦手な人向け。',
      tags: ['無香料', 'アルコールフリー', 'ノンコメドジェニックテスト済み*'] },
    M_HATO_EMU: { cat: 'moist', brand: 'ナチュリエ', name: 'ハトムギ浸透乳液', size: '230ml', price: 825, kind: 'bottle',
      desc: 'なめらかでべたつきにくい乳液。毎日たっぷり使えるサイズ。',
      tags: ['無香料', 'アルコールフリー', 'ノンコメドジェニックテスト済み*'] },
    M_CUREL_EMU: { cat: 'moist', brand: 'キュレル', name: '潤浸保湿 乳液', size: '120ml', price: 2090, kind: 'bottle', med: true,
      desc: 'うるおい成分(セラミド機能成分・ユーカリエキス)入り。肌になじみやすく、しっとりするのにベタつきにくい。',
      tags: ['医薬部外品', '消炎剤配合', '肌荒れ予防'] },
    M_CUREL_CREAM: { cat: 'moist', brand: 'キュレル', name: '潤浸保湿 フェイスクリーム', size: '40g', price: 2970, kind: 'jar', med: true,
      desc: 'うるおい成分入りの顔用クリーム。とてもしっとりするのに、ふわっと軽い使い心地。',
      tags: ['医薬部外品', '無香料', 'アルコールフリー', '弱酸性'] },
    M_CUREL_GEL: { cat: 'moist', brand: 'キュレル', name: '皮脂トラブルケア 保湿ジェル', size: '120ml', price: 2090, kind: 'tube', med: true,
      desc: '皮脂が気になる敏感肌向けシリーズの保湿ジェル。乳液やクリームの代わりに。',
      tags: ['医薬部外品', 'ノンオイリー処方', '無香料'] },

    P_HATO: { cat: 'pack', brand: 'ナチュリエ', name: 'ハトムギ メイク前マスク', size: '28枚入', price: 990, kind: 'sheet',
      desc: '朝の洗顔後に貼って3分待つだけのシートマスク。べたつかないから、はがしたらすぐ次の準備ができる。',
      tags: ['朝3分', 'さっぱり'] },
    P_CICA: { cat: 'pack', brand: 'クリアターン', name: 'CICAモイストマスク', size: '40枚入', price: 1430, kind: 'sheet',
      desc: 'ツボクサ・ドクダミ入りのうるおいシートマスク。1枚で化粧水〜パックまで済む、肌あれ対策タイプ。',
      tags: ['無香料', '弱酸性', 'ノンアルコール', '低刺激処方'] },

    S_MELANO: { cat: 'serum', brand: 'メラノCC', name: '薬用 しみ 集中対策 美容液', size: '20ml', price: 1300, kind: 'dropper', med: true,
      desc: '活性型ビタミンCとビタミンE誘導体入りの薬用美容液。ニキビ予防の有効成分も入っていて、ニキビ跡が気になる肌にもうるおいを補給。',
      tags: ['医薬部外品', 'ビタミンC', 'ニキビ予防'] },
    S_HATO_GEL: { cat: 'serum', brand: 'ナチュリエ', name: 'ハトムギ保湿ジェル', size: '180g', price: 780, kind: 'jar',
      desc: '化粧水のあとに、美容液としても使えるジェル。みずみずしくて、べたつかない。',
      tags: ['無香料', 'アルコールフリー', 'ノンコメドジェニックテスト済み*'] },
    S_CUREL_SERUM: { cat: 'serum', brand: 'キュレル', name: '潤浸保湿 美容液', size: '40g', price: 2750, kind: 'tube', med: true,
      desc: 'セラミド機能成分・ユーカリエキス入り。バリア機能を整えて、肌荒れしにくい潤い肌に。しっかり保湿したい人向け。',
      tags: ['医薬部外品'] },
    S_CUREL_BARRIER: { cat: 'serum', brand: 'キュレル', name: '潤浸保湿 角層深部バリア美容液', size: '30ml', price: 4950, kind: 'dropper', med: true,
      desc: '乾燥・寒暖差でゆらぎやすい敏感肌向け。ベタつかないウォーターベースで、ケアするたび肌荒れを予防。',
      tags: ['医薬部外品', '無香料', 'アルコールフリー', '弱酸性'] },

    /* ---- 韓国コスメ(Qoo10などで人気)。値段は日本の販売ページの目安。海外発送だと送料が別にかかることがある ---- */
    C_BANILA: { cat: 'cleanse', kb: true, brand: 'バニラコ', name: 'クリーンイットゼロ クレンジングバーム(オリジナル)', size: '100ml', price: 2090, kind: 'jar',
      desc: 'バームを乾いた肌になじませ、少し水を足して乳化させてから、ぬるま湯で洗い流す。日焼け止めが落ちにくい人向け。',
      use: '乾いた手と顔になじませる → 少し水を足して乳化 → ぬるま湯で洗い流す。',
      tags: ['K-BEAUTY', 'バームタイプ'] },
    W_COSRX: { cat: 'wash', kb: true, brand: 'COSRX', name: '弱酸性 グッドモーニング ジェルクレンザー', size: '150ml', price: 1460, kind: 'tube',
      desc: 'お肌のpHに近い弱酸性のジェル洗顔。ティーツリー葉油とBHA(ベタイン サリチレート)入りで、皮脂やニキビが気になる人に人気。',
      use: '朝と夜。ぬらした手で泡立てて、目や口のまわりは避けて洗う。アスピリンアレルギーの人は使わない。',
      tags: ['K-BEAUTY', '弱酸性', 'ジェルタイプ'] },
    L_ANUA: { cat: 'lotion', kb: true, brand: 'Anua', name: 'ドクダミ77 ヒアルロン スージングトナー', size: '250ml', price: 2380, kind: 'bottle',
      desc: 'ドクダミ花/葉/茎エキス(整肌成分)を77%配合。軽いとろみで、さっぱりうるおう化粧水。',
      tags: ['K-BEAUTY', 'さっぱり', '大容量'] },
    L_ROUND: { cat: 'lotion', kb: true, brand: 'ラウンドラボ', name: '1025 独島トナー', size: '200ml', price: 2500, kind: 'bottle',
      desc: '海洋深層水ベースの、水みたいな化粧水。パンテノール入りで、べたつかない。無香料。',
      note: 'Qoo10などで2,100〜2,900円くらい(お店で差がある)。',
      tags: ['K-BEAUTY', '無香料', 'べたつかない'] },
    P_ANUA: { cat: 'pack', kb: true, brand: 'Anua', name: 'ドクダミ77 ヒアルロン スージングトナーマスク', size: '7枚入', price: 770, kind: 'sheet',
      desc: 'ツボクサエキス・アラントイン・8種のヒアルロン酸入りのシートマスク。',
      tags: ['K-BEAUTY', '手ごろ'] },
    P_MEDIHEAL: { cat: 'pack', kb: true, brand: 'メディヒール', name: 'ティーツリー ケアソリューション エッセンシャルマスクEX', size: '10枚入', price: 2200, kind: 'sheet',
      desc: 'ティーツリー葉エキス・カミツレエキス・ツボクサエキス入り。乾燥や気温の変化から肌を守って、肌荒れを防ぐシートマスク。',
      use: '洗顔後、化粧水のあとに10〜20分。はがしたら残った美容液をなじませる。',
      tags: ['K-BEAUTY', '10〜20分'] },
    S_TORRIDEN: { cat: 'serum', kb: true, brand: 'トリデン', name: 'ダイブイン セラム', size: '50ml', price: 2230, kind: 'dropper',
      desc: '種類の違うヒアルロン酸を何種類も入れた、みずみずしい美容液。全成分にはセラミドNPやマデカッソシドも入ってる。',
      tags: ['K-BEAUTY', 'ヒアルロン酸', 'べたつきにくい'] },
    S_SNAIL: { cat: 'serum', kb: true, brand: 'COSRX', name: 'アドバンスド スネイル96 ムチン パワーエッセンス', size: '100ml', price: 2200, kind: 'dropper',
      desc: 'カタツムリ分泌液(整肌成分)を96%配合。肌荒れをふせいで、みずみずしく整えるエッセンス。',
      use: '化粧水のあとに2〜3プッシュ。カタツムリ由来の成分なので、アレルギーが心配な人は避ける。',
      tags: ['K-BEAUTY', 'とろみ', '保湿'] },
    S_ANUA_B3: { cat: 'serum', kb: true, brand: 'Anua', name: 'ドクダミ77 B3ZINC スージングセラム', size: '30ml', price: 2580, kind: 'dropper',
      desc: 'ドクダミ成分77%とヒアルロン酸入りで、さっぱり仕上がる美容液。全成分にナイアシンアミドとPCA亜鉛も入ってる。',
      use: '化粧水のあとに少しだけ。ピリッとしたらやめる(ナイアシンアミド入り)。',
      tags: ['K-BEAUTY', 'さっぱり', 'ナイアシンアミド'] },
  };

  /* ================= 選び方のルール ================= */
  const BUDGETS = [5000, 7500, 10000];

  function buildProfile(base, sensChecked, ans) {
    const sens = !!sensChecked || ans.sting >= 2;
    return {
      base, sens,
      acne: ans.acne, concern: ans.concern, rich: ans.rich, cover: ans.cover,
      shave: ans.shave, sting: ans.sting, time: ans.time, budget: ans.budget,
    };
  }

  // 各カテゴリの候補(g = おすすめ度: 上位プラン 4 / ふつう 2 / 節約 1 / 別案 1.5)
  function buildOptions(p) {
    const oilish = p.base === 'oil' || p.base === 'mix';
    const dry = p.base === 'dry';
    const mild = !p.sens || p.sting <= 1;   // ナチュリエの低価格版をすすめてよいか
    const o = { cleanse: [], wash: [], lotion: [], moist: [], pack: [], serum: [] };

    // 1. クレンジング
    if (dry && !p.sens && p.rich >= 2 && p.cover <= 1) {
      o.cleanse.push({ id: 'C_MILK', g: 2, why: '乾燥しやすいから、うるおいを残しながら落とせるミルクタイプ。' });
      o.cleanse.push({ id: 'C_GEL', g: 1, why: '予算をおさえるなら、こすらず落とせるジェルタイプ。' });
    } else {
      o.cleanse.push({ id: 'C_GEL', g: 2, why: p.sens ? 'こすらず落とせて、肌が弱い人でも使いやすいジェルタイプ。' : '日焼け止めなどをこすらず落として、水で流せるジェルタイプ。' });
    }
    if (!p.sens && p.cover >= 2) o.cleanse.push({ id: 'C_BANILA', g: 3, why: '日焼け止めや整髪料をよく使うから、落ちにくい汚れも浮かせる人気のバーム。' });

    // 2. 洗顔
    if (p.acne === 3 || p.sens || dry) {
      if (p.sens && oilish && p.acne !== 3) {
        o.wash.push({ id: 'W_SEBUM', g: 2, why: '皮脂は気になるけど肌も弱いから、やさしく洗えるタイプ。' });
      } else {
        o.wash.push({ id: 'W_FOAM', g: 2, why: p.acne === 3 ? 'いまは肌が荒れ気味やから、刺激をおさえてやさしく洗うタイプ。' : 'うるおいを守りながら洗えて、洗ったあとにつっぱりにくい。' });
      }
    } else if (oilish || p.acne >= 2 || p.concern === 'acne' || p.concern === 'pore') {
      o.wash.push({ id: 'W_ACNE', g: 2, why: 'ニキビ・テカリ・毛穴が気になる肌に。泡でこすらず洗える。' });
      o.wash.push({ id: 'W_COSRX', g: 3, why: '皮脂やニキビが気になるから、弱酸性のジェル洗顔。ティーツリー+BHA入り。' });
      o.wash.push({ id: 'W_BULK', g: 4, why: 'しっかり予算をかけるなら、皮脂汚れを落としつつ水分を残すメンズ洗顔。' });
    } else {
      o.wash.push({ id: 'W_FOAM', g: 2, why: 'バランス型の肌は、やさしく洗うのが基本。' });
      o.wash.push({ id: 'W_ACNE', g: 1, why: '予算をおさえるなら、泡で出てくる薬用の洗顔。' });
    }

    // 3. 化粧水
    if (p.sens || dry || (p.concern === 'dry' && !oilish)) {
      if (p.sens && oilish) {
        o.lotion.push({ id: 'L_SEBUM', g: 2, why: 'テカりも気になるけど、肌が弱いからやさしい処方で。' });
      } else {
        const v = dry ? (p.rich >= 2 ? 'Ⅲ とてもしっとり' : 'Ⅱ しっとり') : (p.rich <= 1 ? 'Ⅰ ややしっとり' : 'Ⅱ しっとり');
        o.lotion.push({ id: 'L_CUREL', variant: v, g: 2, why: dry ? '乾燥が気になるから、うるおい成分入りでしっかり水分補給。' : '肌が弱めやから、無香料・アルコールフリーのやさしいタイプ。' });
      }
      if (mild) o.lotion.push({ id: 'L_HATO', g: 1, why: '予算をおさえるなら、無香料でたっぷり使える大容量。先に腕で試してな。' });
    } else {
      o.lotion.push({ id: 'L_HATO', g: 2, why: 'さっぱり使えて、大容量。たっぷり重ねづけしやすい。' });
      if (p.acne !== 3) {
        const poreLike = p.concern === 'pore' || p.concern === 'mark';
        o.lotion.push({ id: 'L_ANUA', g: poreLike ? 2.9 : 3, why: 'ニキビや肌荒れが気になる人に人気。ドクダミ入りでさっぱり。' });
        o.lotion.push({ id: 'L_ROUND', g: poreLike ? 3 : 2.5, why: '水みたいにさらっとして、べたつかない。毛穴やくすみが気になる人に。' });
      }
      if (!dry && p.acne !== 3) o.lotion.push({ id: 'L_BULK', g: 4, why: 'しっかり予算をかけるなら、ニキビ・肌荒れ向けの薬用メンズ化粧水。' });
    }

    // 4. 保湿(乳液 or クリーム)
    if (p.sens) {
      if (oilish) o.moist.push({ id: 'M_CUREL_GEL', g: 2, why: 'テカりやすいから、軽いジェルで。肌が弱くても使いやすい。' });
      else if (dry && p.rich >= 2) {
        o.moist.push({ id: 'M_CUREL_CREAM', g: 2, why: 'しっかり保湿したいから、クリームでフタをする。' });
        o.moist.push({ id: 'M_CUREL_EMU', g: 1.5, why: '予算をおさえるなら、うるおい成分入りの乳液で。' });
      }
      else o.moist.push({ id: 'M_CUREL_EMU', g: 2, why: '肌荒れを防ぎながら、ベタつかず保湿できる乳液。' });
      if (mild) o.moist.push({ id: 'M_HATO_EMU', g: 1, why: '予算をおさえるなら、無香料でべたつきにくい乳液。先に腕で試してな。' });
    } else if (dry) {
      if (p.rich >= 2) {
        o.moist.push({ id: 'M_CUREL_CREAM', g: 2, why: '乾燥が強いから、クリームでしっかりフタをする。' });
        o.moist.push({ id: 'M_CUREL_EMU', g: 1.5, why: 'クリームが重いなら、うるおい成分入りの乳液で。' });
      } else {
        o.moist.push({ id: 'M_CUREL_EMU', g: 2, why: '乾燥しやすいから、うるおい成分入りの乳液で。' });
      }
      o.moist.push({ id: 'M_HATO_EMU', g: 1, why: '予算をおさえるなら、べたつきにくい乳液。' });
    } else if (p.base === 'oil') {
      if (p.rich >= 2) {
        o.moist.push({ id: 'M_HATO_EMU', g: 2, why: 'しっとりが好きでも、ノンコメドジェニックテスト済みの軽い乳液で。' });
        o.moist.push({ id: 'M_HATO_GEL', g: 1.5, why: 'ベタつきが気になる日は、さらっとしたジェルでもOK。' });
      } else {
        o.moist.push({ id: 'M_HATO_GEL', g: 2, why: 'ベタつくのがイヤ+テカりやすいから、さらっとしたジェルで。' });
        o.moist.push({ id: 'M_HATO_EMU', g: 1.5, why: 'ジェルだと物足りない日は、軽い乳液で。' });
      }
    } else if (p.base === 'mix') {
      if (p.rich >= 2) {
        o.moist.push({ id: 'M_HATO_EMU', g: 2, why: 'ほほが乾燥しやすいから、軽い乳液でうるおいを足す。' });
        o.moist.push({ id: 'M_HATO_GEL', g: 1.5, why: 'Tゾーンがテカる日は、さらっとしたジェルで。' });
      } else {
        o.moist.push({ id: 'M_HATO_GEL', g: 2, why: 'Tゾーンのテカりを考えて、さらっとしたジェルで。' });
        o.moist.push({ id: 'M_HATO_EMU', g: 1.5, why: 'ほほが乾燥する日は、軽い乳液で。' });
      }
    } else {
      o.moist.push({ id: 'M_HATO_EMU', g: 2, why: 'バランス型の肌には、べたつかないなめらかな乳液で十分。' });
    }

    // 5. パック(おまけ)
    if (p.sens || dry) {
      o.pack.push({ id: 'P_CICA', g: 1.5, why: '乾燥や刺激が気になる肌に。無香料のやさしいタイプ。' });
    } else {
      o.pack.push({ id: 'P_HATO', g: 1.5, why: 'さっぱり使えて、朝3分で終わるから続けやすい。' });
      if (p.sting <= 1) o.pack.push({ id: 'P_ANUA', g: 2.5, why: '韓国で人気のドクダミ系。7枚入りで手ごろ。' });
      if (p.sting <= 1 && (p.concern === 'acne' || p.acne >= 2)) o.pack.push({ id: 'P_MEDIHEAL', g: 2.5, why: 'ニキビや肌荒れが気になるから、ティーツリー入りのシートマスク。' });
    }

    // 6. 美容液(おまけ)
    if (p.sens) {
      o.serum.push({ id: 'S_CUREL_SERUM', g: 2, why: '肌が弱めやから、乾燥しやすい敏感肌向けブランドの美容液で。' });
      o.serum.push({ id: 'S_CUREL_BARRIER', g: 4, why: 'しっかり予算をかけるなら、ゆらぎやすい肌向けの新しい美容液。' });
      if (mild) o.serum.push({ id: 'S_HATO_GEL', g: 1, why: '予算をおさえるなら、ジェルを美容液がわりに。先に腕で試してな。' });
    } else if (p.sting === 1) {
      o.serum.push({ id: 'S_HATO_GEL', g: 2, why: '1回ヒリッとしたことがあるから、やさしいジェルを美容液がわりに。' });
    } else {
      o.serum.push({ id: 'S_MELANO', g: p.concern === 'mark' ? 2.5 : 2, why: p.concern === 'mark' || p.acne >= 1 ? 'ニキビや跡が気になるから、薬用のビタミンC美容液を足してみる。' : '余裕があるときに足す、プラスワンの美容液。' });
      o.serum.push({ id: 'S_HATO_GEL', g: 1, why: '予算をおさえるなら、ジェルを美容液がわりに。' });
      const oilAcne = oilish || p.concern === 'acne' || p.concern === 'pore';
      if (oilAcne) o.serum.push({ id: 'S_ANUA_B3', g: 3, why: 'テカリや毛穴が気になるから、さっぱり仕上がるドクダミ系の美容液。' });
      o.serum.push({ id: 'S_TORRIDEN', g: oilAcne ? 2.5 : 3, why: 'べたつきにくくて、うるおいを足せる人気の美容液。' });
      o.serum.push({ id: 'S_SNAIL', g: p.concern === 'mark' ? 3 : 2.5, why: '肌荒れをふせぎながら、みずみずしく整えるエッセンス。' });
    }
    return o;
  }

  // 予算に収まる中で、いちばんおすすめ度が高い組み合わせを選ぶ
  function pickSet(p) {
    const o = buildOptions(p);
    const budget = p.budget || 10000;
    const price = (x) => PRODUCTS[x.id].price;
    const none = null;
    let best = null, cheapest = null;
    for (const c of o.cleanse) for (const w of o.wash) for (const l of o.lotion) for (const m of o.moist)
      for (const pk of o.pack.concat([none])) for (const s of o.serum.concat([none])) {
        if (m.id === 'M_HATO_GEL' && s && s.id === 'S_HATO_GEL') continue;   // 同じジェルが2つにならないように
        const total = price(c) + price(w) + price(l) + price(m) + (pk ? price(pk) : 0) + (s ? price(s) : 0);
        const score = c.g + w.g + l.g + m.g + (pk ? pk.g : 0) + (s ? s.g : 0);
        const cand = { c, w, l, m, pk, s, total, score };
        const basic = total - (pk ? price(pk) : 0) - (s ? price(s) : 0);
        if (!pk && !s && (!cheapest || basic < cheapest.total)) cheapest = cand;
        if (total <= budget && (!best || score > best.score || (score === best.score && total < best.total))) best = cand;
      }
    const over = !best;
    const ch = best || cheapest;
    const out = { total: ch.total, budget, over };
    out.cleanse = ch.c; out.wash = ch.w; out.lotion = ch.l; out.moist = ch.m;
    // おまけ:入ってなくても候補を見せる(入っていないものは included:false)
    out.pack = Object.assign({ bonus: true, included: !!ch.pk }, ch.pk || o.pack[0]);
    out.serum = Object.assign({ bonus: true, included: !!ch.s }, ch.s || o.serum.find((x) => !(ch.m.id === 'M_HATO_GEL' && x.id === 'S_HATO_GEL')) || o.serum[0]);
    return out;
  }

  /* ================= 画面用の文章 ================= */
  const CAT = {
    cleanse: { label: 'クレンジング', step: 'STEP 1', use: '夜、日焼け止めや整髪料を使った日に。洗顔の前にする。', skipNote: '使わなかった日は、洗顔だけでOK。' },
    wash:    { label: '洗顔料', step: 'STEP 2', use: '朝と夜。泡をのせて、指でなでるだけ。こすらない。' },
    lotion:  { label: '化粧水', step: 'STEP 3', use: '洗顔のあと、すぐ。手のひらでやさしくなじませる。' },
    moist:   { label: '乳液・クリーム', step: 'STEP 4', use: '化粧水のあと、うすくのばす。ニキビができやすい所は少なめに。' },
    pack:    { label: 'パック', step: 'おまけ', use: '週に1〜2回から。説明書の時間をこえない。' },
    serum:   { label: '美容液', step: 'おまけ', use: '化粧水のあとに少しだけ。ピリッとしたらすぐやめる。' },
  };

  function profileChips(p) {
    const c = [BASES[p.base].name];
    if (p.sens) c.push('敏感肌ぎみ');
    c.push(['ニキビ:ほぼなし', 'ニキビ:ときどき', 'ニキビ:多め', 'ニキビ:荒れ気味'][p.acne]);
    c.push({ acne: '悩み:ニキビ', pore: '悩み:毛穴・テカリ', dry: '悩み:乾燥', mark: '悩み:跡・くすみ' }[p.concern]);
    c.push('予算:〜' + p.budget.toLocaleString('ja-JP') + '円');
    return c;
  }

  function extraNotes(p) {
    const n = [];
    if (p.shave >= 2) n.push('髭剃りのあとは、すぐ化粧水と保湿。カミソリは清潔なものを使って、同じ所を何回もなぞらない。');
    else if (p.shave === 1) n.push('髭剃りをした日は、そのあと早めに保湿しよう。');
    if (p.shave === 3) n.push('剃るとヒリヒリ・赤くなるときは、剃る頻度や道具を見直してみて。続くなら皮膚科に相談してな。');
    if (p.cover === 0) n.push('日焼け止めや整髪料を使わない日は、クレンジングはおやすみして洗顔だけでOK。');
    if (p.cover >= 2) n.push('日焼け止めは洗顔だけだと残ることがあるから、使った日はクレンジングも。');
    if (p.time <= 1) n.push('時間がないなら、まずは「洗顔・化粧水・乳液(クリーム)」の3つだけでOK。おまけは余裕がある日に。');
    if (p.time >= 4) n.push('時間があるなら、おまけのパックは週1〜2回の「ごほうび」にしてみて。');
    return n;
  }

  /* ================= Node でのテスト用 ================= */
  if (typeof document === 'undefined') {
    if (typeof module !== 'undefined') module.exports = { QUESTIONS, PRODUCTS, BASES, BUDGETS, buildProfile, pickSet };
    return;
  }

  /* ================= DOM ヘルパー ================= */
  const $ = (id) => document.getElementById(id);
  function h(tag, attrs, kids) {
    const el = document.createElement(tag);
    if (attrs) for (const k of Object.keys(attrs)) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    (kids || []).forEach((c) => { if (c != null) el.append(c.nodeType ? c : document.createTextNode(c)); });
    return el;
  }
  const NS = 'http://www.w3.org/2000/svg';

  /* ---- 写真がないときの仮イラスト ---- */
  function placeholderSVG(kind, label) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 110');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label + '(写真は準備中)');
    const shapes = {
      pump:    '<rect x="38" y="6" width="26" height="8" rx="3" fill="#14112b"/><rect x="46" y="14" width="10" height="12" fill="#14112b"/><rect x="28" y="26" width="46" height="76" rx="12" fill="#fff" stroke="#14112b" stroke-width="4"/><rect x="28" y="52" width="46" height="26" fill="#b8ff2c" stroke="#14112b" stroke-width="4"/>',
      tube:    '<path d="M30 12h40l6 78H24z" fill="#fff" stroke="#14112b" stroke-width="4" stroke-linejoin="round"/><rect x="34" y="90" width="32" height="14" rx="3" fill="#14112b"/><rect x="31" y="40" width="38" height="24" fill="#ff6bf0" stroke="#14112b" stroke-width="4"/>',
      bottle:  '<rect x="42" y="6" width="16" height="14" rx="3" fill="#14112b"/><rect x="26" y="20" width="48" height="82" rx="14" fill="#fff" stroke="#14112b" stroke-width="4"/><rect x="26" y="50" width="48" height="28" fill="#00e5ff" stroke="#14112b" stroke-width="4"/>',
      jar:     '<rect x="20" y="30" width="60" height="16" rx="5" fill="#14112b"/><rect x="24" y="46" width="52" height="52" rx="10" fill="#fff" stroke="#14112b" stroke-width="4"/><rect x="24" y="62" width="52" height="20" fill="#ffe600" stroke="#14112b" stroke-width="4"/>',
      sheet:   '<rect x="22" y="14" width="56" height="84" rx="8" fill="#fff" stroke="#14112b" stroke-width="4"/><ellipse cx="50" cy="46" rx="16" ry="20" fill="#b68bff" stroke="#14112b" stroke-width="3"/><circle cx="43" cy="42" r="3" fill="#14112b"/><circle cx="57" cy="42" r="3" fill="#14112b"/>',
      dropper: '<rect x="40" y="4" width="20" height="22" rx="8" fill="#14112b"/><rect x="44" y="26" width="12" height="10" fill="#14112b"/><rect x="30" y="36" width="40" height="66" rx="10" fill="#fff" stroke="#14112b" stroke-width="4"/><rect x="30" y="58" width="40" height="22" fill="#ff9a1f" stroke="#14112b" stroke-width="4"/>',
    };
    svg.innerHTML = shapes[kind] || shapes.bottle;
    return svg;
  }

  function photoEl(id, pr) {
    const wrap = h('div', { class: 'photo' });
    const img = h('img', { src: PHOTO_DIR + id + PHOTO_EXT, alt: pr.brand + ' ' + pr.name + 'の写真', loading: 'lazy', width: 300, height: 330 });
    img.addEventListener('error', () => {
      wrap.replaceChildren(placeholderSVG(pr.kind, pr.brand + ' ' + pr.name));
    }, { once: true });
    wrap.append(img);
    return wrap;
  }

  function yen(n) { return n.toLocaleString('ja-JP') + '円'; }

  function productCard(cat, sel) {
    const pr = PRODUCTS[sel.id];
    const info = CAT[cat];
    const tags = pr.tags.map((t) => h('li', { class: 'tag' + (t === '医薬部外品' ? ' is-med' : '') + (t === 'K-BEAUTY' ? ' is-kb' : ''), text: t }));
    const nameText = pr.name + (sel.variant ? '(' + sel.variant + ')' : '');
    return h('article', { class: 'prod k-' + cat + (sel.bonus ? ' is-bonus' : '') }, [
      h('p', { class: 'prod-step' }, [h('b', { text: info.step }), info.label]),
      h('div', { class: 'prod-main' }, [
        photoEl(sel.id, pr),
        h('div', { class: 'prod-info' }, [
          h('p', { class: 'prod-brand', text: pr.brand }),
          h('h3', { class: 'prod-name', text: nameText }),
          h('p', { class: 'prod-price' }, ['約' + yen(pr.price), h('small', { text: (pr.size ? ' / ' + pr.size : '') })]),
          sel.bonus ? h('p', { class: 'incl ' + (sel.included ? 'is-in' : 'is-out'), text: sel.included ? 'この予算に入ってるで' : '今回の予算には入ってないよ' }) : null,
        ]),
      ]),
      h('p', { class: 'prod-desc', text: pr.desc }),
      h('p', { class: 'prod-why' }, [h('span', { text: 'なぜ?' }), sel.why]),
      h('ul', { class: 'tags', 'aria-label': '特徴' }, tags),
      h('p', { class: 'prod-use' }, [h('b', { text: 'つかいかた ' }), pr.use || info.use]),
      pr.kb ? h('p', { class: 'prod-kb', text: '韓国コスメ。Qoo10など韓国から届くお店は、送料が別にかかることがあるよ。' + (pr.note ? pr.note : '') }) : null,
    ]);
  }

  /* ================= 画面制御 ================= */
  const els = {
    intro: $('intro'), start: $('start'), quiz: $('quiz'), result: $('result'),
    pickForm: $('pick-form'), pickErr: $('pick-error'), baseGrid: $('base-grid'),
    chip: $('picked-chip'), coach: $('coach-say'),
    ptext: $('progress-text'), pbar: $('progress-bar'), pfill: $('progress-fill'),
    form: $('quiz-form'), legend: $('q-legend'), hint: $('q-hint'), opts: $('q-options'), err: $('q-error'),
    back: $('back-btn'), next: $('next-btn'),
    resBody: $('res-body'),
  };

  const state = { base: null, sens: false, idx: 0, answers: [] };

  function show(which) {
    els.intro.hidden = which !== 'intro';
    els.start.hidden = which !== 'start';
    els.quiz.hidden = which !== 'quiz';
    els.result.hidden = which !== 'result';
    window.scrollTo(0, 0);
  }

  // 肌タイプ:感覚で選べるカード(顔はSVGで描く)
  const FACE_COL = { norm: '#b8ff2c', oil: '#ffe600', dry: '#b68bff', mix: '#ff9a1f', yes: '#ff6bf0', no: '#00e5ff' };
  const MOUTH = {
    norm: '<path d="M18 36q8 8 16 0" fill="none" stroke="#14112b" stroke-width="3" stroke-linecap="round"/>',
    oil:  '<path d="M17 35q9 10 18 0z" fill="#fff" stroke="#14112b" stroke-width="3" stroke-linejoin="round"/><path d="M17 12l4 5M26 9v6M35 12l-4 5" stroke="#14112b" stroke-width="2.5" stroke-linecap="round"/>',
    dry:  '<path d="M17 39q3.5-5 6.5 0t6.5 0 5-3" fill="none" stroke="#14112b" stroke-width="3" stroke-linecap="round"/><path d="M8 28l5 2-3 3M44 28l-5 2 3 3" fill="none" stroke="#14112b" stroke-width="2" stroke-linecap="round"/>',
    mix:  '<path d="M19 38h14" stroke="#14112b" stroke-width="3" stroke-linecap="round"/><path d="M26 4a22 22 0 0 1 0 44z" fill="#fff" opacity=".5"/>',
    yes:  '<path d="M17 38q4-5 9 0t9 0" fill="none" stroke="#14112b" stroke-width="3" stroke-linecap="round"/><circle cx="14" cy="32" r="4" fill="#ff3b6b" opacity=".6"/><circle cx="38" cy="32" r="4" fill="#ff3b6b" opacity=".6"/>',
    no:   '<path d="M17 34q9 10 18 0" fill="none" stroke="#14112b" stroke-width="3" stroke-linecap="round"/>',
  };
  function faceSVG(kind) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 52 52');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.innerHTML = '<circle cx="26" cy="26" r="23" fill="' + FACE_COL[kind] + '" stroke="#14112b" stroke-width="3.5"/><circle cx="18" cy="22" r="3" fill="#14112b"/><circle cx="34" cy="22" r="3" fill="#14112b"/>' + MOUTH[kind];
    return svg;
  }
  const FEEL = {
    norm: { nick: '安定のバランサー', sub: 'あぶらも水分も、ちょうどいいバランス' },
    oil:  { nick: 'フルパワー型', sub: 'テカリやすいけれど、うるおいはある肌' },
    dry:  { nick: 'クールなドライ型', sub: '水分が足りなくて、つっぱりやすい肌' },
    mix:  { nick: 'ツインフェイス型', sub: 'Tゾーンはテカるのに、ほおは乾く肌' },
  };
  document.querySelectorAll('[data-face]').forEach((el) => el.append(faceSVG(el.dataset.face)));
  Object.keys(BASES).forEach((k) => {
    const f = FEEL[k];
    const input = h('input', { type: 'radio', name: 'base', value: k, id: 'base-' + k });
    els.baseGrid.append(h('label', { class: 'feel feel-' + k, for: 'base-' + k }, [
      input,
      h('span', { class: 'feel-face' }, [faceSVG(k)]),
      h('em', { text: f.nick }),
      h('strong', { text: BASES[k].name }),
      h('small', { text: f.sub }),
    ]));
    input.addEventListener('change', () => { els.pickErr.textContent = ''; });
  });

  els.pickForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const sel = els.pickForm.querySelector('input[name="base"]:checked');
    const sens = els.pickForm.querySelector('input[name="sens"]:checked');
    if (!sel || !sens) {
      els.pickErr.textContent = !sel ? '診断で出た肌タイプを、1つえらんでな。' : '「敏感肌」が出たかどうかも、えらんでな。';
      (!sel ? els.baseGrid : els.pickForm.querySelector('.sens-row')).querySelector('input').focus();
      return;
    }
    state.base = sel.value;
    state.sens = sens.value === '1';
    state.idx = 0;
    state.answers = [];
    els.chip.textContent = BASES[state.base].name + (state.sens ? ' + 敏感ぎみ' : '');
    renderQuestion();
    show('quiz');
    els.legend.focus();
  });

  function renderQuestion() {
    const q = QUESTIONS[state.idx];
    const n = QUESTIONS.length;
    els.coach.textContent = q.coach;
    els.ptext.textContent = (state.idx + 1) + ' / ' + n;
    els.pbar.setAttribute('aria-valuenow', String(state.idx + 1));
    els.pbar.setAttribute('aria-valuemax', String(n));
    els.pfill.style.width = ((state.idx + 1) / n * 100) + '%';
    els.legend.replaceChildren(h('span', { class: 'q-label', text: 'Q' + (state.idx + 1) }), q.title);
    els.hint.textContent = q.hint || '';
    els.err.textContent = '';
    els.opts.replaceChildren();
    q.options.forEach((o, i) => {
      const id = 'opt-' + state.idx + '-' + i;
      const input = h('input', { type: 'radio', name: 'q' + state.idx, id, value: String(i) });
      if (state.answers[state.idx] === i) input.checked = true;
      input.addEventListener('change', () => { els.err.textContent = ''; });
      els.opts.append(h('label', { class: 'option', for: id }, [input, h('span', { class: 'option-text', text: o.t })]));
    });
    els.next.textContent = state.idx === n - 1 ? '結果を見る' : '次へ';
  }

  els.back.addEventListener('click', () => {
    if (state.idx === 0) { show('start'); return; }
    state.idx -= 1;
    renderQuestion();
    els.legend.focus();
  });

  els.form.addEventListener('submit', (e) => {
    e.preventDefault();
    const sel = els.form.querySelector('input[type="radio"]:checked');
    if (!sel) {
      els.err.textContent = '1つえらんでから、次へ進んでな。';
      els.opts.querySelector('input').focus();
      return;
    }
    state.answers[state.idx] = Number(sel.value);
    if (state.idx < QUESTIONS.length - 1) {
      state.idx += 1;
      renderQuestion();
      els.legend.focus();
    } else {
      buildResult();
    }
  });

  /* ================= 結果(縦にスクロール) ================= */
  function upgradeBoxes(p, set, order) {
    const L = (c) => CAT[c].label;
    const tiers = BUDGETS.filter((b) => b > p.budget).slice(0, 2);
    if (!tiers.length) {
      return [h('p', { class: 'up-note', text: 'いちばん上の予算で選んでるで。これ以上は、まず使ってみて、足りんところだけ足していけばOK。' })];
    }
    return tiers.map((t) => {
      const hi = pickSet(Object.assign({}, p, { budget: t }));
      const lines = [];
      order.forEach((c) => {
        const a = set[c], b = hi[c];
        const pa = PRODUCTS[a.id], pb = PRODUCTS[b.id];
        const inA = !a.bonus || a.included, inB = !b.bonus || b.included;
        if (!inA && inB) lines.push(L(c) + '(おまけ)も入る:' + pb.brand + ' ' + pb.name);
        else if (inA && inB && a.id !== b.id && pb.price > pa.price) {
          lines.push(L(c) + 'が「' + pb.brand + ' ' + pb.name + '」に(+約' + yen(pb.price - pa.price) + ')');
        }
      });
      const diff = hi.total - set.total;
      return h('div', { class: 'up-box' }, [
        h('h3', { text: '予算を〜' + yen(t) + 'に上げると' }),
        lines.length
          ? h('ul', { class: 'up-list' }, lines.slice(0, 4).map((x) => h('li', { text: x })))
          : h('p', { text: 'いまの肌なら、大きな変わりはないで。' }),
        h('p', { class: 'up-sum', text: '合計 約' + yen(hi.total) + (diff > 0 ? '(いまより +約' + yen(diff) + ')' : '') }),
      ]);
    });
  }

  function buildResult() {
    const ans = {};
    QUESTIONS.forEach((q, i) => { ans[q.key] = q.options[state.answers[i]].v; });
    const p = buildProfile(state.base, state.sens, ans);
    const set = pickSet(p);
    const order = ['cleanse', 'wash', 'lotion', 'moist', 'pack', 'serum'];
    const L = (c) => CAT[c].label;
    const root = els.resBody;
    root.replaceChildren();

    root.append(h('section', { class: 'set-hero', 'aria-labelledby': 'res-title' }, [
      h('p', { class: 'ticket-en', 'aria-hidden': 'true', text: 'YOUR SKINCARE SET' }),
      h('h2', { id: 'res-title', tabindex: '-1' }, ['あなた専用の', h('br'), h('em', { text: 'スキンケア一式' }), 'できたで!']),
      h('div', { class: 'chips' }, profileChips(p).map((t, i) => h('span', { class: 'chip' + (i === 1 && p.sens ? ' chip-sens' : ''), text: t }))),
      h('img', { src: 'char.webp', width: 581, height: 760, alt: '' }),
      h('p', { class: 'say', text: '4つが基本。おまけは余裕が出てきたら!' }),
    ]));

    const lines = order.filter((c) => !set[c].bonus || set[c].included)
      .map((c) => h('li', null, [h('span', { text: L(c) + (set[c].bonus ? '(おまけ)' : '') }), h('b', { text: '約' + yen(PRODUCTS[set[c].id].price) })]));
    root.append(h('section', { class: 'budget-box', 'aria-labelledby': 'bud-h' }, [
      h('h2', { id: 'bud-h', class: 'bud-title', text: 'ねだんの目安' }),
      h('ul', { class: 'bud-list' }, lines),
      h('p', { class: 'bud-total' }, [h('span', { text: '合計' }), h('b', { text: '約' + yen(set.total) })]),
      h('p', { class: 'bud-note', text: set.over
        ? '予算は〜' + yen(set.budget) + 'やったけど、いまの肌に合わせると、いちばん安くしてもこのくらいになるで。まずは1つずつそろえるのもアリ。'
        : '予算〜' + yen(set.budget) + 'に合わせて選んだで。値段は2026年12月ごろの目安(税込)。お店で変わるよ。' }),
    ]));

    root.append(h('h2', { class: 'block-title', text: 'まずはこの4つ' }));
    ['cleanse', 'wash', 'lotion', 'moist'].forEach((c) => root.append(productCard(c, set[c])));

    root.append(h('div', { class: 'bonus-title' }, [h('span', { class: 'ribbon', 'aria-hidden': 'true', text: 'OMAKE' }), h('h2', { class: 'block-title', text: 'おまけ(余裕が出てきたら)' })]));
    root.append(h('p', { class: 'bonus-note', text: 'パックと美容液は、余裕が出てきたら足すプラスワン。まずは4つから始めてな。' }));
    ['pack', 'serum'].forEach((c) => root.append(productCard(c, set[c])));

    root.append(h('section', { class: 'up-wrap', 'aria-labelledby': 'up-h' }, [
      h('h2', { id: 'up-h', class: 'block-title', text: '予算を上げたら、こうなるで' }),
      ...upgradeBoxes(p, set, order),
    ]));

    root.append(h('section', { 'aria-labelledby': 'flow-h' }, [
      h('h2', { id: 'flow-h', class: 'block-title', text: '使う順番' }),
      h('div', { class: 'flow-row' }, [
        h('div', { class: 'flow-box' }, [
          h('h3', { text: '夜' }),
          h('ol', null, [
            h('li', { text: L('cleanse') + '(使った日だけ)' }),
            h('li', { text: L('wash') }), h('li', { text: L('lotion') }),
            h('li', { class: 'is-bonus', text: L('serum') + '(おまけ)' }),
            h('li', { text: L('moist') }),
          ]),
          h('p', { text: 'パックは週1〜2回、洗顔のあと。' }),
        ]),
        h('div', { class: 'flow-box' }, [
          h('h3', { text: '朝' }),
          h('ol', null, [h('li', { text: L('wash') }), h('li', { text: L('lotion') }), h('li', { text: L('moist') }), h('li', { text: '日焼け止め' })]),
          h('p', { text: '朝のパックを使うなら、洗顔のあと。' }),
        ]),
      ]),
    ]));

    const notes = extraNotes(p);
    if (notes.length) root.append(h('section', { class: 'notice notice-note' }, [h('h3', { text: 'あなたへのひとこと' }), h('ul', null, notes.map((t) => h('li', { text: t })))]));
    if (p.acne >= 2) root.append(h('section', { class: 'notice' }, [h('h3', { text: 'ニキビが多い・痛いときは' }), h('p', { text: 'スキンケアだけでがんばらず、皮膚科で相談するのも大事な選択肢やで。保護者の人にも話してみてな。' })]));

    root.append(h('section', { class: 'notice' }, [
      h('h3', { text: '使う前に' }),
      h('ul', null, [
        h('li', { text: '初めて使うものは、腕の内側などで少し試してから顔に。' }),
        h('li', { text: 'ヒリヒリ・赤み・かゆみが出たら使うのをやめる。' }),
        h('li', { text: '成分や仕様は変わることがある。買う前にパッケージを見てな。' }),
      ]),
    ]));

    root.append(h('div', { class: 'res-actions' }, [
      h('button', { type: 'button', class: 'btn btn-primary btn-block', id: 'retry-btn', text: 'もう一度診断する' }),
      h('a', { class: 'btn btn-ghost btn-block', href: 'https://konikoni5241.github.io/koninao/', text: '肌タイプ診断にもどる' }),
    ]));
    root.append(h('p', { class: 'disclaimer', text: DISCLAIMER }));
    root.append(h('p', { class: 'foot-small', text: '商品の紹介は選ぶときの目安で、効果を保証するものではありません。画像・商標は各メーカーのものです。' }));

    show('result');
    $('res-title').focus();
  }

  els.resBody.addEventListener('click', (e) => {
    if (!e.target.closest('#retry-btn')) return;
    state.base = null; state.sens = false; state.idx = 0; state.answers = [];
    els.pickForm.reset();
    show('intro');
    $('intro-title').focus();
  });
  document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { show('start'); $('start-title').focus(); }));
})();
