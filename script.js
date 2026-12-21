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
        { v: 'mark', t: 'ニキビ跡(赤み・茶色い跡)が気になる' },
        { v: 'dull', t: 'くすみ・シミが気になる' },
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
    { key: 'budget', title: '最後! 予算はどれくらい?', hint: 'クレンジング・洗顔・化粧水・保湿の4つの合計の目安。パックと美容液は別やで。結果画面であとから変えられる。',
      coach: 'これで最後や! 予算は結果画面でも変えられるで。',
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
    C_MILK: {"cat":"cleanse","brand":"キュレル","name":"潤浸保湿 乳液ケアメイク落とし","size":"200ml","price":1650,"kind":"pump","desc":"乳液でメイクや汚れをふきとるタイプ。水で流さなくていいから、帰ってすぐ使える。","tags":["ふきとり","無香料","弱酸性","アルコール無添加"],"days":70},
    C_GEL: {"cat":"cleanse","brand":"キュレル","name":"ジェルメイク落とし","size":"130g","price":1100,"kind":"tube","med":true,"desc":"やわらかいジェルで、日焼け止めなどをこすらず落として水で洗い流すタイプ。べたつきやヌルつきがない。","tags":["医薬部外品","洗い流す","無香料","消炎剤配合"],"days":65},
    C_BANILA: {"cat":"cleanse","kb":true,"brand":"バニラコ","name":"クリーンイットゼロ クレンジングバーム(オリジナル)","size":"100ml","price":2090,"kind":"jar","desc":"バームを乾いた肌になじませ、少し水を足して乳化させてから、ぬるま湯で洗い流す。日焼け止めが落ちにくい人向け。","use":"乾いた手と顔になじませる → 少し水を足して乳化 → ぬるま湯で洗い流す。","tags":["K-BEAUTY","バームタイプ"],"days":60},
    W_FOAM: {"cat":"wash","brand":"キュレル","name":"潤浸保湿 泡洗顔料","size":"150ml","price":1760,"kind":"pump","med":true,"desc":"肌のうるおい成分「セラミド」を守りながら洗う泡の洗顔。洗ったあとにつっぱりにくい。","tags":["医薬部外品","無香料","弱酸性","泡タイプ"],"days":60},
    W_SEBUM: {"cat":"wash","brand":"キュレル","name":"皮脂トラブルケア 泡洗顔料","size":"150ml","price":1760,"kind":"pump","med":true,"desc":"セラミドを守りながら、肌荒れやベタつきのもとになる余分な皮脂をしっかり落とす泡の洗顔。","tags":["医薬部外品","無香料","弱酸性","泡タイプ"],"days":60},
    L_ANUA: {"cat":"lotion","kb":true,"brand":"Anua","name":"ドクダミ77 ヒアルロン スージングトナー","size":"250ml","price":2380,"kind":"bottle","desc":"ドクダミ花/葉/茎エキス(整肌成分)を77%配合。軽いとろみで、さっぱりうるおう化粧水。","tags":["K-BEAUTY","さっぱり","大容量"],"days":60},
    L_CUREL: {"cat":"lotion","brand":"キュレル","name":"潤浸保湿 化粧水","size":"150ml","price":2090,"kind":"bottle","med":true,"desc":"うるおい成分(セラミド機能成分)入り。乾燥しやすい敏感な肌向け。しっとり具合を3つから選べる。","tags":["医薬部外品","無香料","アルコールフリー","弱酸性"],"days":40},
    L_SEBUM: {"cat":"lotion","brand":"キュレル","name":"皮脂トラブルケア 化粧水","size":"150ml","price":2090,"kind":"bottle","med":true,"desc":"皮脂が気になる敏感肌向けのシリーズの化粧水。さっぱりめで、肌が弱い人でも使いやすいブランド。","tags":["医薬部外品","皮脂ケア"],"days":40},
    M_CUREL_EMU: {"cat":"moist","brand":"キュレル","name":"潤浸保湿 乳液","size":"120ml","price":2090,"kind":"bottle","med":true,"desc":"うるおい成分(セラミド機能成分・ユーカリエキス)入り。肌になじみやすく、しっとりするのにベタつきにくい。","tags":["医薬部外品","消炎剤配合","肌荒れ予防"],"days":60},
    M_CUREL_CREAM: {"cat":"moist","brand":"キュレル","name":"潤浸保湿 フェイスクリーム","size":"40g","price":2970,"kind":"jar","med":true,"desc":"うるおい成分入りの顔用クリーム。とてもしっとりするのに、ふわっと軽い使い心地。","tags":["医薬部外品","無香料","アルコールフリー","弱酸性"],"days":50},
    M_CUREL_GEL: {"cat":"moist","brand":"キュレル","name":"皮脂トラブルケア 保湿ジェル","size":"120ml","price":2090,"kind":"tube","med":true,"desc":"皮脂が気になる敏感肌向けシリーズの保湿ジェル。乳液やクリームの代わりに。","tags":["医薬部外品","ノンオイリー処方","無香料"],"days":60},
    S_MELANO: {"cat":"serum","brand":"メラノCC","name":"薬用 しみ 集中対策 美容液","size":"20ml","price":1300,"kind":"dropper","med":true,"desc":"活性型ビタミンCとビタミンE誘導体入りの薬用美容液。ニキビ予防の有効成分も入っていて、ニキビ跡が気になる肌にもうるおいを補給。","tags":["医薬部外品","ビタミンC","ニキビ予防"],"days":45},
    S_ANUA_B3: {"cat":"serum","kb":true,"brand":"Anua","name":"ドクダミ77 B3ZINC スージングセラム","size":"30ml","price":2580,"kind":"dropper","desc":"ドクダミ成分77%とヒアルロン酸入りで、さっぱり仕上がる美容液。全成分にナイアシンアミドとPCA亜鉛も入ってる。","use":"化粧水のあとに少しだけ。ピリッとしたらやめる(ナイアシンアミド入り)。","tags":["K-BEAUTY","さっぱり","ナイアシンアミド"],"days":60},
    X_ORBIS: {"cat":"cleanse","brand":"オルビス","name":"ザ クレンジング オイル","size":"120mL","price":2200,"kind":"bottle","days":60,"desc":"メイクも日焼け止めもするんと落ちるオイル。洗浄力は強め(5段階で4)。脂性〜乾燥まで幅広く使える。","tags":["洗い流す","オイル","洗浄力しっかり"]},
    X_ANUAOIL: {"cat":"cleanse","brand":"Anua","name":"ドクダミ ポアコントロール クレンジングオイル","size":"200mL","price":2450,"kind":"pump","days":100,"kb":true,"desc":"ドクダミ系の韓国オイル。皮脂・毛穴が気になる人向けで、洗浄力はしっかり。香料が入ってる。","tags":["K-BEAUTY","オイル","毛穴ケア","香料入り"]},
    X_COW: {"cat":"cleanse","brand":"カウブランド無添加","name":"メイク落としミルク","size":"180mL","price":1155,"kind":"pump","days":90,"desc":"やさしく落とすミルクタイプ。洗浄力は弱め(5段階で1)だから、軽いメイクや日焼け止めだけの日向け。敏感肌用。","tags":["ミルク","無添加","やさしい"]},
    X_FANCL: {"cat":"cleanse","brand":"ファンケル","name":"マイルドクレンジング オイル","size":"120mL","price":1980,"kind":"pump","days":60,"desc":"無添加処方のオイル。乾燥しやすい肌でも、しっかりメイクを落としたい人向け。","tags":["オイル","無添加","洗浄力しっかり"]},
    X_WM: {"cat":"cleanse","brand":"マツキヨ ウィズメソッド","name":"アクティブクレンズ CLオイル","size":"150mL","price":1100,"kind":"bottle","days":75,"desc":"マツキヨで買える、お手ごろ価格のクレンジングオイル。混合・乾燥肌向け。","tags":["オイル","プチプラ","マツキヨ"]},
    X_SOFT: {"cat":"cleanse","brand":"ソフティモ","name":"スピーディクレンジングオイル","size":"240mL","price":768,"kind":"bottle","days":120,"desc":"大容量でお手ごろなオイル。脂性・混合肌向けで、ドラッグストアで買いやすい。","tags":["オイル","プチプラ","大容量"]},
    X_MUJI: {"cat":"cleanse","brand":"無印良品","name":"マイルドジェルクレンジング","size":"150g","price":690,"kind":"tube","days":75,"desc":"やわらかいジェルで、軽めのメイクや日焼け止めを落とす。ほとんどの肌質で使いやすくて、値段も安い。","tags":["ジェル","プチプラ","洗い流す"]},
    X_VEGAN: {"cat":"cleanse","brand":"ヴィーガンイフェクト","name":"青麦LHAクレンジングジェル","size":"205mL","price":2340,"kind":"pump","days":90,"kb":true,"note":"しみやすい人はやめておく。","desc":"スキンケアに時間をかけたくない人向け。クレンジングと洗顔を1回で済ませたい人のレビューが多い。LHA(角質ケア成分)入りで、公式の「洗顔不要」表記は未確認。","tags":["K-BEAUTY","時短","LHA配合"]},
    N_SENKA_B: {"cat":"wash","brand":"SENKA(センカ)","name":"パーフェクトホイップ(青)","size":"120g","price":550,"kind":"tube","days":90,"desc":"もこもこの濃い泡で洗えるロングセラー洗顔。500円台で買いやすい。洗い残しがないようにしっかり流してな。","tags":["プチプラ","泡洗顔","ロングセラー"]},
    N_SENKA_S: {"cat":"wash","brand":"SENKA(センカ)","name":"プレミアム パーフェクトホイップ クリア(銀)","size":"120g","price":770,"kind":"tube","days":90,"desc":"毎日使える角質ケア洗顔(医薬部外品)。ニキビ予防成分(サリチル酸)入りで、毛穴のつまりや余分な皮脂がきになる人向け。","tags":["医薬部外品","ニキビ予防","角質ケア"]},
    N_SKINLIFE_W: {"cat":"wash","brand":"スキンライフ","name":"薬用泡のふんわり洗顔","size":"160mL","price":605,"kind":"pump","days":60,"desc":"ニキビ予防の薬用(医薬部外品)泡洗顔。オイルフリーで、ノンコメドジェニックテスト済み(全員にできないわけではない)。ニキビが気になる人向け。","tags":["医薬部外品","ニキビ予防","泡タイプ","オイルフリー"]},
    N_SKINLIFE_L: {"cat":"lotion","brand":"スキンライフ","name":"薬用化粧水","size":"","price":770,"kind":"bottle","days":45,"desc":"ニキビ予防の薬用(医薬部外品)化粧水。さっぱり系で、ニキビが気になる人向け。バージョンによってアルコールが入ってるから、しみる人は注意。","tags":["医薬部外品","ニキビ予防","さっぱり"]},
    N_SHIRO: {"cat":"lotion","brand":"肌ラボ","name":"白潤 薬用美白化粧水","size":"170ml","price":990,"kind":"bottle","days":45,"desc":"「白潤」の通常タイプ。美白有効成分(トラネキサム酸)と、肌荒れ・ニキビ予防成分(アラントイン)入り。さっぱり仕上がり。","tags":["医薬部外品","美白","さっぱり"]},
    N_SHIROP: {"cat":"lotion","brand":"肌ラボ","name":"白潤プレミアム 薬用浸透美白化粧水","size":"170ml","price":990,"kind":"bottle","days":45,"desc":"「白潤」より上のグレード。うるおい成分(ヒアルロン酸2種・ビタミンC誘導体など)が増えて、しっとり寄り。無香料・アルコールフリー。","tags":["医薬部外品","美白","しっとり","アルコールフリー"]},
    N_GOKU_P: {"cat":"lotion","brand":"肌ラボ","name":"極潤プレミアム ヒアルロン液","size":"170ml","price":990,"kind":"bottle","days":45,"desc":"ヒアルロン酸8種入りの、とろみのある化粧水。乾燥して粉をふく人向けで、しっかりうるおう。","tags":["保湿","とろみ","弱酸性"]},
    N_GOKU_Y: {"cat":"lotion","brand":"肌ラボ","name":"薬用 極潤スキンコンディショナー","size":"170ml","price":990,"kind":"bottle","days":45,"note":"価格は店で違う(本体の最安値は未確認)。","desc":"ニキビ・肌荒れ予防の薬用(医薬部外品)。ハトムギ・ドクダミ・カミツレ入りで、すっとする使い心地。無香料・無着色。","tags":["医薬部外品","ニキビ予防","さっぱり","無香料"]},
    N_MELANO_L: {"cat":"lotion","brand":"メラノCC","name":"薬用しみ対策 美白化粧水","size":"170ml","price":990,"kind":"bottle","days":45,"desc":"ビタミンC誘導体入りの薬用(医薬部外品)美白化粧水。シミ・ニキビ跡のくすみが気になる人向け。柑橘系の香料入りで、敏感肌パッチテスト済み(全員に出ないわけではない)。","tags":["医薬部外品","ビタミンC","香料入り"]},
    N_MINON_L: {"cat":"lotion","brand":"ミノン","name":"アミノモイスト モイストチャージ ローション I","size":"150ml","price":2200,"kind":"bottle","days":40,"desc":"アミノ酸系の保湿成分入り。無香料・無着色・アルコール無添加で、肌がデリケートな人向け。値段は高めやけど、刺激が少ない処方。","tags":["無香料","低刺激処方","アルコール無添加"]},
    N_SHIROP_E: {"cat":"moist","brand":"肌ラボ","name":"白潤プレミアム 薬用浸透美白乳液","size":"140ml","price":990,"kind":"bottle","days":70,"desc":"白潤プレミアムの化粧水と合わせて使う乳液(医薬部外品)。うるおいを守って、べたつきすぎない。","tags":["医薬部外品","美白","乳液"]},
    N_SHIRO_G: {"cat":"moist","brand":"肌ラボ","name":"白潤 薬用美白ジェル","size":"100g","price":1331,"kind":"jar","days":60,"desc":"さっぱりしたジェル(医薬部外品)。美白有効成分と肌荒れ予防成分入りで、べたつくのがいやな人向け。ノンコメドジェニックテスト済み(全員にできないわけではない)。","tags":["医薬部外品","美白","ジェル","さっぱり"]},
    N_MINON_M: {"cat":"moist","brand":"ミノン","name":"アミノモイスト モイストチャージ ミルク","size":"","price":2310,"kind":"bottle","days":60,"desc":"アミノ酸系の保湿成分入りの乳液。肌がデリケートな人でも使いやすい、やさしい保湿。","tags":["無香料","低刺激処方"]},
    N_MINON_C: {"cat":"moist","brand":"ミノン","name":"アミノモイスト モイストチャージ クリーム","size":"40g","price":2530,"kind":"jar","days":50,"desc":"しっかり保湿したい人向けのクリーム。乾燥がきついデリケートな肌向け。","tags":["無香料","低刺激処方","しっとり"]},
    N_VT_CICA: {"cat":"moist","brand":"VT","name":"CICA クリーム","size":"50ml","price":2730,"kind":"tube","days":50,"kb":true,"desc":"ツボクサとセラミド入りのジェルクリーム。ベタつきにくくて、ニキビ・皮脂が気になる人にも使いやすい。容器がアルミのチューブ。","tags":["K-BEAUTY","ジェル","CICA"]},
    N_VT2X: {"cat": "pack", "brand": "VT", "name": "CICA デイリースージングマスク 2X", "size": "25枚", "price": 2420, "kind": "sheet", "days": 25, "kb": true, "use": "洗顔・化粧水のあと、説明書の時間。毎日1枚使ってもOK(ここでは毎日使う前提で計算)。", "desc": "ツボクサ成分が2倍になったシートマスク。セラミド5種入りで、肌がゆらぎやすい日のごほうびに。マツキヨでも売ってる。", "tags": ["K-BEAUTY", "CICA", "セラミド"]},
    N_ANUA_AZA: {"cat":"serum","brand":"Anua","name":"アゼライン酸15 インテンスカーミングセラム","size":"30ml","price":2950,"kind":"dropper","days":60,"kb":true,"note":"店によって値段がバラバラ(オープン価格)。","desc":"アゼライン酸15%入り。皮脂・ニキビが気になる人向けで、さっぱり。合わずに荒れたというレビューもあるから、夜だけ少量から。","tags":["K-BEAUTY","皮脂ケア","さっぱり"]},
    N_COSRX_ARB: {"cat":"serum","brand":"COSRX","name":"RX ザ・アルファアルブチン2 ニキビ跡ケアセラム","size":"50ml","price":2480,"kind":"dropper","days":90,"kb":true,"desc":"アルブチン2%・トラネキサム酸・ナイアシンアミド入りで、ニキビ跡のくすみが気になる人向け。エタノール入り。","tags":["K-BEAUTY","跡ケア","エタノール入り"]},
    N_COSRX_NIA: {"cat":"serum","brand":"COSRX","name":"RX ザ・ナイアシンアミド15セラム","size":"20ml","price":2300,"kind":"dropper","days":45,"kb":true,"desc":"ナイアシンアミド15%+亜鉛入り。皮脂・毛穴が気になる人向け。濃度が高いから、ピリッとしたらやめる。","tags":["K-BEAUTY","毛穴ケア","高濃度"]},
    N_KLAIRS_BLUE: {"cat": "serum", "brand": "クレアス", "name": "ブルードロップ", "size": "20ml", "price": 3520, "kind": "dropper", "days": 90, "kb": true, "note": "公式のQoo10では2,800円ほど。", "desc": "グアイアズレン(整肌成分)の青い美容液。ニキビや赤みが気になる肌を落ち着かせて、整えたいときに。成分は5つに絞ってある。", "tags": ["K-BEAUTY", "ニキビ・赤み", "鎮静ケア"], "use": "気になるところだけに、2〜3滴を部分使い。顔ぜんたいに塗らんでもOK。"},
    N_KLAIRS_PDRN: {"cat":"serum","brand":"クレアス","name":"PDRN ビタペプチド毛穴リペアセラム","size":"35ml","price":3080,"kind":"dropper","days":60,"kb":true,"desc":"ビタミンC・PDRN・ペプチド入り。毛穴・ハリが気になる人向けで、とろみがある。","tags":["K-BEAUTY","毛穴ケア"]},

    N_VT_DAILY: {"cat": "pack", "brand": "VT", "name": "CICA デイリースージングマスク", "size": "30枚", "price": 2420, "kind": "sheet", "days": 30, "kb": true, "use": "洗顔・化粧水のあと、10〜15分。毎日1枚使ってもOK(ここでは毎日使う前提で計算)。", "desc": "ツボクサ入りの、薄くてピタッと密着する毎日用シート(ピンセット付き)。荒れて乾いた肌にさっと水分ケア。30枚入りで、マツキヨでも買える。", "tags": ["K-BEAUTY", "デイリー", "CICA"]},
    N_VT_DRICH: {"cat": "pack", "brand": "VT", "name": "シカデイリーリッチマスク", "size": "30枚", "price": 2640, "kind": "sheet", "days": 30, "kb": true, "use": "洗顔・化粧水のあと、説明書の時間。毎日1枚使ってもOK(ここでは毎日使う前提で計算)。", "desc": "ゆらぎやすい肌を整えるツボクサ入りの、エッセンスたっぷりの毎日用マスク。リッチ寄りで、乾燥が気になる日向け。マツキヨで買える。", "tags": ["K-BEAUTY", "デイリー", "しっとり"]},
    N_LUL_RED: {"cat": "pack", "brand": "ルルルン", "name": "ルルルンプレシャス RED(三層保湿)", "size": "32枚", "price": 1870, "kind": "sheet", "days": 32, "note": "値段は店で変わる(1,870円は目安)。", "use": "洗顔のあと、5〜10分。毎日朝晩に使えるタイプ。ここでは1日1枚の前提で計算。", "desc": "三層構造の厚手シートに化粧水がたっぷり。乾燥が気になる肌向けの毎日用フェイスマスク。肌の調子によってピリッとするというクチコミもあるから、最初は短めに。", "tags": ["デイリー", "保湿", "化粧水マスク"]},
    N_LUL_WHITE: {"cat": "pack", "brand": "ルルルン", "name": "ルルルンプレシャス WHITE(光彩スイッチ)", "size": "32枚", "price": 1980, "kind": "sheet", "days": 32, "use": "洗顔のあと、5〜10分。毎日朝晩に使えるタイプ。ここでは1日1枚の前提で計算。", "desc": "くすみやツヤ感、キメの乱れが気になる肌向けの毎日用フェイスマスク。無香料。化粧水がたっぷりしみてる。", "tags": ["デイリー", "くすみケア", "無香料"]},
    N_ANUA_VIT: {"cat": "serum", "brand": "Anua", "name": "ビタミン10 ポアストリクスセラム", "size": "20ml", "price": 2580, "kind": "dropper", "days": 45, "kb": true, "use": "洗顔後、化粧水の前か後に少しだけ。ピリッとしたらやめる。", "desc": "ビタミンC(5%+誘導体3種)とナイアシンアミドなどが入った、毛穴・くすみ向けの美容液。セラミド・ツボクサ入りで、ノンコメドジェニックテスト済み(全員にできないわけではない)。最初はピリッとする人もいる。", "tags": ["K-BEAUTY", "ビタミンC", "毛穴ケア"]},
    N_ANUA_RET: {"cat": "serum", "brand": "Anua", "name": "レチノール0.3 ナイアシンリニューイングセラム", "size": "30ml", "price": 2970, "kind": "pump", "days": 60, "kb": true, "use": "夜だけ。最初の2週間は2日に1回。朝は使わず、使った翌日の日焼け止めは必ず。目のまわりは避ける。", "desc": "レチノール0.3%とナイアシンアミド5%入りのエイジングケア美容液。レチノール初心者向けに低刺激をうたってるけど、刺激が出る人もいるから、はじめの2週間は2日に1回、夜だけ。", "tags": ["K-BEAUTY", "レチノール", "夜用"]},
    N_ANUA_PDRN: {"cat": "serum", "brand": "Anua", "name": "PDRN ヒアルロン酸100 セラム", "size": "30ml", "price": 2970, "kind": "dropper", "days": 60, "kb": true, "desc": "PDRN・ヒアルロン酸・コラーゲン入りの、うるおい・ツヤ向けの美容液。乾燥でくすんだ感じや、ハリが気になる人向け。", "tags": ["K-BEAUTY", "保湿", "PDRN"]},
  };

  /* ================= 選び方のルール =================
   * 予算(budget)がかかるのは「基本の4つ」(クレンジング・洗顔・化粧水・保湿)だけ。
   * パックと美容液は予算に関係なく、肌タイプ・悩みで決める(おまけ)。
   * かなり敏感な人(「ヒリヒリがよくある」)にだけ、キュレルとカウブランドを当てる。
   */
  const BUDGETS = [5000, 7500, 10000];
  const STRICT = ['C_GEL', 'C_MILK', 'X_COW', 'W_FOAM', 'W_SEBUM', 'L_CUREL', 'L_SEBUM', 'M_CUREL_EMU', 'M_CUREL_CREAM', 'M_CUREL_GEL'];

  // 「こんな人に」の一言(商品ごと)
  const WHY = {
    X_VEGAN: '時間をかけたくない人に。クレンジングと洗顔をまとめたい人向け',
    X_ORBIS: 'しっかりメイクや日焼け止めを、ちゃんと落としたい人に',
    X_ANUAOIL: '皮脂・毛穴が気になって、メイクもする人に',
    X_COW: 'かなり敏感な肌に。洗浄力は弱めやから、軽い日向け',
    X_FANCL: '乾燥しやすいけど、しっかり落としたい人に',
    X_WM: 'マツキヨで買えて、お手ごろ価格で続けやすい',
    X_SOFT: 'プチプラで大容量。脂性・混合肌でも使いやすい',
    X_MUJI: '刺激が少なめで、安くて続けやすい',
    C_GEL: 'かなり敏感な肌に。こすらず落とせるジェル',
    C_MILK: '乾燥しやすい肌に。ふきとりでラク',
    C_BANILA: 'しっかりメイクも落としたいときに',
    W_FOAM: 'かなり敏感な肌に。つっぱりにくい泡洗顔',
    W_SEBUM: 'かなり敏感やけど、皮脂も気になる人に',
    N_SENKA_B: 'ふつうの洗顔で十分な人に。安くて続けやすい',
    N_SENKA_S: 'ニキビ・毛穴のつまりが気になる人に(角質ケア)',
    N_SKINLIFE_W: 'ニキビが気になる人に。ニキビ予防の薬用',
    L_ANUA: '皮脂・ニキビが気になる人に。さっぱり系',
    N_SKINLIFE_L: 'ニキビが気になる人に。ニキビ予防の薬用',
    N_SHIRO: 'さっぱりめで、美白ケアもしたい人に',
    N_SHIROP: 'しっとりめで、美白ケアもしたい人に(白潤よりうるおい強め)',
    N_GOKU_P: '乾燥・粉ふきが気になる人に。とろみで保湿',
    N_GOKU_Y: 'ニキビ・肌荒れ予防をしたい人に。さっぱり',
    N_MELANO_L: 'ニキビ跡のくすみ・シミが気になる人に',
    N_MINON_L: '肌がデリケートな人に。低刺激処方の化粧水',
    L_CUREL: 'かなり敏感な肌に。乾燥しやすい人向け',
    L_SEBUM: 'かなり敏感やけど、皮脂も気になる人に',
    N_SHIROP_E: '白潤プレミアムの化粧水と合わせて使いたい人に',
    N_SHIRO_G: 'ベタつきがいやな人に。さっぱりジェル',
    N_MINON_M: '肌がデリケートな人に。やさしい保湿',
    N_MINON_C: '乾燥がきつくて、デリケートな人に',
    N_VT_CICA: '皮脂・ニキビが気になるけど、保湿はしたい人に',
    M_CUREL_EMU: 'かなり敏感な肌に。やさしい乳液',
    M_CUREL_CREAM: 'かなり敏感で、乾燥もきつい人に',
    M_CUREL_GEL: 'かなり敏感やけど、ベタつきがいやな人に',
    N_VT2X: '肌がゆらぎやすい日・ニキビが気になるときに',
    S_ANUA_B3: '皮脂・毛穴・ニキビが気になる人に',
    N_ANUA_AZA: '皮脂・ニキビが気になる人に(まず夜だけ少量)',
    N_COSRX_ARB: 'ニキビ跡のくすみが気になる人に',
    N_COSRX_NIA: '皮脂・毛穴が気になる人に(高濃度やからピリッとしたらやめる)',
    S_MELANO: 'ニキビ・跡が気になる人に。手が届きやすい値段',
    N_KLAIRS_BLUE: 'ニキビや赤みが気になるところに。部分使いでOK',
    N_KLAIRS_PDRN: '毛穴・ハリが気になる人に',
    N_VT_DAILY: '毎日さっとケアしたい人に。ゆらぎ・荒れが気になるとき',
    N_VT_DRICH: '乾燥が気になる日に。しっとりめの毎日用',
    N_LUL_RED: '乾燥が気になる人に。化粧水たっぷりの毎日用',
    N_LUL_WHITE: 'くすみ・ツヤ不足が気になる人に。毎日用',
    N_ANUA_VIT: '毛穴・くすみが気になる人に(ビタミン系)',
    N_ANUA_RET: 'エイジングケアに興味がある人に(夜だけ・慣らしながら)',
    N_ANUA_PDRN: '乾燥・ハリ不足が気になる人に。うるおい重視',
  };

  function buildProfile(base, sensChecked, ans) {
    const sens = !!sensChecked || ans.sting >= 2;
    return {
      base, sens,
      acne: ans.acne, concern: ans.concern, rich: ans.rich, cover: ans.cover,
      shave: ans.shave, sting: ans.sting, time: ans.time, budget: ans.budget,
    };
  }

  // 候補は [商品ID, おすすめ度]。おすすめ度が高いものが選ばれる
  function cleanseCands(p) {
    const hard = p.sting >= 2, sens = p.sens;
    if (p.time === 1 && !hard) return [['X_VEGAN', 5], ['X_MUJI', 3]];
    if (sens && p.sting < 3) return p.cover >= 2 ? [['X_FANCL', 5], ['X_MUJI', 4]] : [['X_MUJI', 5], ['X_FANCL', 4]];
    if (sens) {
      if (p.cover >= 2) return [['C_GEL', 5], ['X_COW', 4.2], ['X_MUJI', 3.4]];
      return p.base === 'dry' ? [['C_MILK', 5.3], ['X_COW', 5], ['C_GEL', 4.2], ['X_MUJI', 3.4]] : [['X_COW', 5], ['C_GEL', 4.2], ['X_MUJI', 3.4]];
    }
    const L = p.cover >= 2
      ? { oil: ['X_ANUAOIL', 'C_BANILA', 'X_ORBIS', 'X_SOFT', 'X_MUJI'], mix: ['X_ORBIS', 'X_WM', 'X_SOFT', 'C_BANILA', 'X_MUJI'], dry: ['X_FANCL', 'X_ORBIS', 'X_WM', 'C_BANILA', 'X_MUJI'], norm: ['X_ORBIS', 'C_BANILA', 'X_WM', 'X_SOFT', 'X_MUJI'] }[p.base]
      : { oil: ['X_MUJI', 'X_SOFT', 'C_GEL'], mix: ['X_MUJI', 'X_WM', 'C_GEL'], dry: p.rich >= 2 ? ['C_MILK', 'X_MUJI', 'C_GEL'] : ['X_MUJI', 'C_GEL', 'C_MILK'], norm: ['X_MUJI', 'C_GEL'] }[p.base];
    // ソフティモは、予算がきびしいとき・メイクする脂性/混合肌の安い選択肢(大容量)
    return L.map((k, i) => [k, k === 'X_SOFT' && p.cover >= 2 && p.base === 'oil' ? 4.1 : 5 - i * 0.8]);
  }
  function washCands(p) {
    const o = p.base === 'oil' || p.base === 'mix', dry = p.base === 'dry', sens = p.sens, hard = p.sting >= 2;
    const c = [];
    c.push(['W_FOAM', sens ? 5 : dry ? 4 : 1 + (p.acne === 3 ? 1 : 0)]);
    if (o && sens) c.push(['W_SEBUM', 5.3]);
    c.push(['N_SENKA_B', 3 + (dry ? 0.5 : 0) + (p.base === 'norm' ? 1 : 0)]);
    if (!sens && p.acne < 3 && !dry) c.push(['N_SENKA_S', (p.acne >= 1 || p.concern === 'acne' || p.concern === 'pore') ? 4.5 : 2]);
    if (!hard) c.push(['N_SKINLIFE_W', (p.acne >= 2 || p.concern === 'acne') ? 5 : (p.acne >= 1 ? 3 : 1.5) - (sens ? 1 : 0)]);
    return c;
  }
  function lotionCands(p) {
    const o = p.base === 'oil' || p.base === 'mix', dry = p.base === 'dry', sens = p.sens, hard = p.sting >= 2;
    const c = [], ac = p.acne >= 1 || p.concern === 'acne' || p.concern === 'pore' || p.concern === 'mark', dl = p.concern === 'dull';
    c.push(['L_ANUA', (ac && o) ? 4.9 : ac ? 4 : (sens ? 3 : 2.5)]);
    c.push(['L_CUREL', (p.sting >= 3 && dry) ? 6.2 : sens && dry ? 5 : dry ? 3.5 : sens ? 3.5 : 1]);
    if (o && (sens || p.acne >= 2)) c.push(['L_SEBUM', p.sting >= 3 ? 6.2 : sens ? 4.5 : 2]);
    if (!sens && !dry) c.push(['N_SKINLIFE_L', (p.acne >= 2 || p.concern === 'acne') ? 4.5 : (p.acne >= 1 ? 3 : 1.5) + (o ? 0.5 : 0)]);
    c.push(['N_SHIRO', dl ? 4.2 : (ac ? 3.8 : 3) + (o ? 0.3 : 0)]);
    c.push(['N_SHIROP', dl ? 5 : sens ? 4 : dry ? 3.6 : 3.2]);
    c.push(['N_GOKU_P', dry || p.rich >= 2 ? 5 : sens ? 3 : 2]);
    if (!hard) c.push(['N_GOKU_Y', ac && !dry ? (p.acne >= 2 ? 5.1 : 4) : sens ? 3 : 1.5]);
    if (!hard) c.push(['N_MELANO_L', (dl && !sens && !dry) ? 5.3 : dl ? 4.8 : (p.acne >= 1 ? 3 : 2)]);
    c.push(['N_MINON_L', hard ? 6 : sens ? 5 : dry ? 3.5 : 1]);
    return c;
  }
  function moistCands(p) {
    const o = p.base === 'oil' || p.base === 'mix', dry = p.base === 'dry', sens = p.sens;
    const ac = p.acne >= 1 || p.concern === 'acne' || p.concern === 'mark';
    const c = [];
    c.push(['N_SHIROP_E', p.concern === 'dull' ? 4.5 : sens ? 3.5 : 3]);
    c.push(['N_SHIRO_G', (o || p.rich <= 1) ? 5 : ac ? 4.5 : (dry && p.rich >= 2 ? 1 : 2.5)]);
    c.push(['N_MINON_M', sens ? 5 : dry ? 3.5 : 1.5]);
    if (sens && dry && p.rich >= 2) c.push(['N_MINON_C', 5.5]); else if (dry && p.rich >= 3) c.push(['N_MINON_C', 4.5]);
    c.push(['N_VT_CICA', (o && (ac || p.concern === 'pore')) ? 5.2 : ac || o ? 4.2 : sens ? 3.5 : 2]);
    c.push(['M_CUREL_EMU', (p.sting >= 3 && p.base === 'norm') ? 5.3 : sens && dry ? 4 : sens ? 3 : 1]);
    if (dry && p.rich >= 2) c.push(['M_CUREL_CREAM', p.sting >= 3 ? 5.8 : p.rich >= 3 ? (sens ? 4.5 : 3.5) : 0.5]);
    if (o && sens) c.push(['M_CUREL_GEL', p.sting >= 3 ? 5.3 : 4]);
    return c;
  }
  function packCands(p) {
    const o = p.base === 'oil' || p.base === 'mix', dry = p.base === 'dry', sens = p.sens, hard = p.sting >= 2;
    const c = [['N_VT2X', sens || p.acne >= 2 || p.concern === 'mark' ? 4.2 : 3]];
    c.push(['N_VT_DAILY', sens ? 4.5 : (o || p.acne >= 1) ? 3.8 : 3.2]);
    c.push(['N_VT_DRICH', dry ? 4.6 : 1.5]);
    if (!hard) c.push(['N_LUL_RED', dry ? 4.4 : 2]);
    if (!hard) c.push(['N_LUL_WHITE', p.concern === 'dull' ? 4.8 : 2.2]);
    return c;
  }
  function serumCands(p) {
    const o = p.base === 'oil' || p.base === 'mix', dry = p.base === 'dry', sens = p.sens, hard = p.sting >= 2;
    const mk = p.concern === 'mark', dl = p.concern === 'dull', pore = p.concern === 'pore', ac = p.concern === 'acne' || p.acne >= 2;
    const c = [['S_ANUA_B3', (o || pore || ac) ? 4.5 : 3.5]];
    if (!hard) c.push(['N_ANUA_VIT', (pore || mk || dl) ? 4.8 : 2.8]);
    if (!sens && !dry) c.push(['N_ANUA_AZA', ac ? 5 : 2.5]);
    if (!sens && !hard && p.acne <= 1) c.push(['N_ANUA_RET', (mk || dl || p.concern === 'dry') && !o ? 5.2 : 1.8]);
    c.push(['N_ANUA_PDRN', (dry || p.concern === 'dry') ? 5 : sens ? 4 : 2.4]);
    if (!hard) c.push(['N_COSRX_ARB', mk ? 5 : dl ? 4 : 2]);
    if (!sens && !dry) c.push(['N_COSRX_NIA', (pore || o) ? 4.5 : 2]);
    if (!hard) c.push(['S_MELANO', (mk && p.acne >= 1 && !sens) ? 5.1 : (mk || dl) ? 4.4 : 2]);
    c.push(['N_KLAIRS_BLUE', (sens || ac || mk) ? 4.6 : 2.2]);
    if (!hard) c.push(['N_KLAIRS_PDRN', (pore && dry) ? 5.1 : pore ? 3.8 : 2]);
    return c;
  }
  const allow = (p, A) => (p.sting >= 3 ? A : A.filter((x) => STRICT.indexOf(x[0]) < 0));
  const sel = (x, bonus) => ({ id: x[0], why: WHY[x[0]] || '', bonus: !!bonus });
  const priceOf = (id) => PRODUCTS[id].price;

  // 基本の4つ:予算に収まる中で、いちばんおすすめ度が高い組み合わせ
  function pickBasic(p) {
    const budget = p.budget || 10000;
    const C = allow(p, cleanseCands(p)), W = allow(p, washCands(p)), L = allow(p, lotionCands(p)), M = allow(p, moistCands(p));
    let best = null;
    for (const c of C) for (const w of W) for (const l of L) for (const m of M) {
      const total = priceOf(c[0]) + priceOf(w[0]) + priceOf(l[0]) + priceOf(m[0]);
      if (total > budget) continue;
      const score = c[1] + w[1] + l[1] + m[1];
      if (!best || score > best.score + 1e-9 || (Math.abs(score - best.score) < 1e-9 && total < best.total)) best = { score, total, ids: [c, w, l, m] };
    }
    let over = false;
    if (!best) {
      over = true;
      const cheap = (A) => A.slice().sort((a, b) => priceOf(a[0]) - priceOf(b[0]))[0];
      const ids = [cheap(C), cheap(W), cheap(L), cheap(M)];
      best = { total: ids.reduce((s, x) => s + priceOf(x[0]), 0), ids };
    }
    return { ids: best.ids, total: best.total, over };
  }
  // パック・美容液:予算に関係なく、肌タイプ・悩みで2つずつ
  function pickExtras(p) {
    const top2 = (A) => A.slice().sort((a, b) => b[1] - a[1] || priceOf(a[0]) - priceOf(b[0])).slice(0, 2);
    return { pack: top2(packCands(p)), serum: top2(allow(p, serumCands(p))) };
  }
  function pickSet(p) {
    const b = pickBasic(p), x = pickExtras(p);
    return {
      budget: p.budget || 10000, total: b.total, over: b.over,
      cleanse: sel(b.ids[0]), wash: sel(b.ids[1]), lotion: sel(b.ids[2]), moist: sel(b.ids[3]),
      packs: x.pack.map((v) => sel(v, true)), serums: x.serum.map((v) => sel(v, true)),
    };
  }

  /* ================= 使える期間・1日あたりの費用(目安) =================
   * days は「朝晩ふつうの量で使ったら、およそ何日もつか」のざっくりした目安(人によって変わる)
   */
  function perDay(id) { const pr = PRODUCTS[id]; return pr.price / pr.days; }
  function periodText(days) {
    if (days < 40) return '約' + days + '日';
    const m = Math.round(days / 30 * 2) / 2;
    return '約' + days + '日(約' + m + 'ヶ月)';
  }
  function perDayText(v) { return v < 10 ? '約' + (Math.round(v * 10) / 10) + '円' : '約' + Math.round(v) + '円'; }

  /* ================= 画面用の文章 ================= */
  const CAT = {
    cleanse: { label: 'クレンジング', step: 'STEP 1', use: '夜、日焼け止めや整髪料を使った日に。洗顔の前にする。', skipNote: '使わなかった日は、洗顔だけでOK。' },
    wash:    { label: '洗顔料', step: 'STEP 2', use: '朝と夜。泡をのせて、指でなでるだけ。こすらない。' },
    lotion:  { label: '化粧水', step: 'STEP 3', use: '洗顔のあと、すぐ。手のひらでやさしくなじませる。' },
    moist:   { label: '乳液・クリーム', step: 'STEP 4', use: '化粧水のあと、うすくのばす。ニキビができやすい所は少なめに。' },
    pack:    { label: 'パック', step: 'おまけ', use: '洗顔のあと。デイリー系は毎日OK。説明書の時間をこえない。' },
    serum:   { label: '美容液', step: 'おまけ', use: '化粧水のあとに少しだけ。ピリッとしたらすぐやめる。' },
  };

  function profileChips(p) {
    const c = [BASES[p.base].name];
    if (p.sens) c.push('敏感肌ぎみ');
    c.push(['ニキビ:ほぼなし', 'ニキビ:ときどき', 'ニキビ:多め', 'ニキビ:荒れ気味'][p.acne]);
    c.push({ acne: '悩み:ニキビ', pore: '悩み:毛穴・テカリ', dry: '悩み:乾燥', mark: '悩み:ニキビ跡', dull: '悩み:くすみ・シミ' }[p.concern]);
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
    if (typeof module !== 'undefined') module.exports = { QUESTIONS, PRODUCTS, BASES, BUDGETS, buildProfile, pickSet, perDay, periodText };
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
          sel.bonus ? h('p', { class: 'incl is-out', text: '予算の外(おまけ)' }) : null,
        ]),
      ]),
      h('p', { class: 'prod-desc', text: pr.desc }),
      h('p', { class: 'prod-why' }, [h('span', { text: 'こんな人に' }), sel.why]),
      h('dl', { class: 'prod-cost' }, [
        h('div', null, [h('dt', { text: '使える期間' }), h('dd', { text: periodText(pr.days) })]),
        h('div', null, [h('dt', { text: '1日あたり' }), h('dd', { text: perDayText(perDay(sel.id)) })]),
      ]),
      h('ul', { class: 'tags', 'aria-label': '特徴' }, tags),
      h('p', { class: 'prod-use' }, [h('b', { text: 'つかいかた ' }), pr.use || info.use]),
      pr.kb ? h('p', { class: 'prod-kb', text: '韓国コスメ。Qoo10など韓国から届くお店は、送料が別にかかることがあるよ。' + (pr.note ? pr.note : '') }) : (pr.note ? h('p', { class: 'prod-kb', text: pr.note }) : null),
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

  const state = { base: null, sens: false, idx: 0, answers: [], profile: null, budOpen: false, budMsg: '' };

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
  // 予算を上げたとき、基本の4つがどう変わるか(パック・美容液は予算と関係ないので入れない)
  function upgradeBoxes(p, set) {
    const basics = ['cleanse', 'wash', 'lotion', 'moist'];
    const L = (c) => CAT[c].label;
    const tiers = BUDGETS.filter((b) => b > p.budget).slice(0, 2);
    if (!tiers.length) {
      return [h('p', { class: 'up-note', text: 'いちばん上の予算で選んでるで。これ以上は、まず使ってみて、足りんところだけ足していけばOK。' })];
    }
    return tiers.map((t) => {
      const hi = pickSet(Object.assign({}, p, { budget: t }));
      const lines = [];
      basics.forEach((c) => {
        const a = set[c], b = hi[c];
        const pa = PRODUCTS[a.id], pb = PRODUCTS[b.id];
        if (a.id !== b.id && pb.price > pa.price) lines.push(L(c) + 'が「' + pb.brand + ' ' + pb.name + '」に(+約' + yen(pb.price - pa.price) + ')');
      });
      const diff = hi.total - set.total;
      return h('div', { class: 'up-box' }, [
        h('h3', { text: '予算を〜' + yen(t) + 'に上げると' }),
        lines.length
          ? h('ul', { class: 'up-list' }, lines.slice(0, 4).map((x) => h('li', { text: x })))
          : h('p', { text: 'いまの肌なら、大きな変わりはないで。' }),
        h('p', { class: 'up-sum', text: '基本の4つの合計 約' + yen(hi.total) + (diff > 0 ? '(いまより +約' + yen(diff) + ')' : '') }),
      ]);
    });
  }

  function getProfile() {
    const ans = {};
    QUESTIONS.forEach((q, i) => { ans[q.key] = q.options[state.answers[i]].v; });
    return buildProfile(state.base, state.sens, ans);
  }

  function renderResult(opts) {
    const p = state.profile;
    const set = pickSet(p);
    const basics = ['cleanse', 'wash', 'lotion', 'moist'];
    const L = (c) => CAT[c].label;
    const root = els.resBody;
    root.replaceChildren();

    root.append(h('section', { class: 'set-hero', 'aria-labelledby': 'res-title' }, [
      h('p', { class: 'ticket-en', 'aria-hidden': 'true', text: 'YOUR SKINCARE SET' }),
      h('h2', { id: 'res-title', tabindex: '-1' }, ['あなた専用の', h('br'), h('em', { text: 'スキンケア一式' }), 'できたで!']),
      h('div', { class: 'chips' }, profileChips(p).map((t, i) => h('span', { class: 'chip' + (i === 1 && p.sens ? ' chip-sens' : ''), text: t }))),
      h('img', { src: 'char.webp', width: 581, height: 760, alt: '' }),
      h('p', { class: 'say', text: '基本は4つ。おまけは余裕が出てきたら!' }),
    ]));

    // ねだんの目安(基本の4つだけ)
    const sumDay = basics.reduce((s, c) => s + perDay(set[c].id), 0);
    const rows = basics.map((c) => {
      const id = set[c].id;
      return h('li', null, [
        h('span', { text: L(c) }),
        h('span', { class: 'bud-cost' }, [h('b', { text: '約' + yen(priceOf(id)) }), h('small', { text: '1日 ' + perDayText(perDay(id)) })]),
      ]);
    });
    const changePanel = h('div', { class: 'bud-change' }, [
      h('button', { type: 'button', class: 'btn btn-ghost btn-block', id: 'bud-toggle', 'aria-expanded': state.budOpen ? 'true' : 'false', 'aria-controls': 'bud-panel', text: '予算を変更する' }),
      h('div', { id: 'bud-panel', class: 'bud-panel', hidden: !state.budOpen }, [
        h('p', { class: 'bud-hint', text: '押すだけで、診断をやり直さんと基本の4つが入れ替わるで。' }),
        h('div', { class: 'bud-opts', role: 'group', 'aria-label': '予算をえらぶ' }, BUDGETS.map((b) =>
          h('button', { type: 'button', class: 'bud-opt', 'data-budget': String(b), 'aria-pressed': b === p.budget ? 'true' : 'false', text: '〜' + b.toLocaleString('ja-JP') + '円' }))),
      ]),
      h('p', { class: 'bud-status', id: 'bud-status', role: 'status', 'aria-live': 'polite', text: state.budMsg || '' }),
    ]);
    root.append(h('section', { class: 'budget-box', 'aria-labelledby': 'bud-h' }, [
      h('h2', { id: 'bud-h', class: 'bud-title', text: '基本の4つの合計' }),
      h('p', { class: 'bud-sub', text: '予算〜' + yen(p.budget) + ' の中で選んだよ(パックと美容液は入ってない)' }),
      h('ul', { class: 'bud-list' }, rows),
      h('p', { class: 'bud-total' }, [h('span', { text: '買うときの合計' }), h('b', { text: '約' + yen(set.total) })]),
      h('p', { class: 'bud-total bud-day' }, [h('span', { text: '1日あたりの合計' }), h('b', { text: perDayText(sumDay) })]),
      h('p', { class: 'bud-month', text: '1か月(30日)だと、約' + yen(Math.round(sumDay * 30)) + 'のペース' }),
      h('p', { class: 'bud-note', text: (set.over
        ? '予算は〜' + yen(set.budget) + 'やったけど、いまの肌に合わせると、いちばん安くしてもこのくらいになるで。まずは1つずつそろえるのもアリ。'
        : '値段は2026年12月ごろの目安(税込)。お店で変わるよ。')
        + ' 1日あたりは、朝晩ふつうの量で使ったときの目安で、人によって変わるで。' }),
      changePanel,
    ]));

    root.append(h('h2', { class: 'block-title', text: 'まずはこの4つ' }));
    basics.forEach((c) => root.append(productCard(c, set[c])));

    root.append(h('section', { class: 'up-wrap', 'aria-labelledby': 'up-h' }, [
      h('h2', { id: 'up-h', class: 'block-title', text: '予算を上げたら、こうなるで' }),
      ...upgradeBoxes(p, set),
    ]));

    // おまけ(予算に関係なく、肌と悩みで選ぶ)
    root.append(h('div', { class: 'bonus-title' }, [h('span', { class: 'ribbon', 'aria-hidden': 'true', text: 'OMAKE' }), h('h2', { class: 'block-title', text: 'おまけ(余裕が出てきたら)' })]));
    root.append(h('p', { class: 'bonus-note', text: 'パックと美容液は、予算とは関係なく、あなたの肌と悩みに合わせて選んだで。上の4つの合計には入ってない。ほしいものだけ、あとから足してな。' }));
    root.append(h('h3', { class: 'sub-title', text: 'パックのおすすめ' }));
    set.packs.forEach((s) => root.append(productCard('pack', s)));
    root.append(h('h3', { class: 'sub-title', text: '美容液のおすすめ' }));
    set.serums.forEach((s) => root.append(productCard('serum', s)));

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
          h('p', { text: 'パックは洗顔のあと。デイリー系は毎日使ってもOK。' }),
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

    root.append(h('section', { class: 'begin-box', 'aria-labelledby': 'begin-h' }, [
      h('h2', { id: 'begin-h', text: 'はじめてなら、ここから始めよ' }),
      h('p', { text: 'これは「正解」やなくて、スタート地点や。まずは基本の4つを1〜2か月使ってみて、肌の調子を見てな。' }),
      h('ul', null, [
        h('li', { text: '合わんかったら、別のに替えてOK。色々試しながら、自分に合うものを見つけていこ。' }),
        h('li', { text: '新しいものは、1つずつ足す。いっぺんに増やすと、どれが合わんかったかわからんくなるで。' }),
        h('li', { text: 'おまけ(パック・美容液)は、基本の4つに慣れてから。気になるものを1つだけ足してみてな。' }),
        h('li', { text: '予算は結果画面でいつでも変えられる。無理せず、続けられる金額がいちばんや。' }),
      ]),
    ]));

    root.append(h('div', { class: 'res-actions' }, [
      h('button', { type: 'button', class: 'btn btn-primary btn-block', id: 'retry-btn', text: 'もう一度診断する' }),
      h('a', { class: 'btn btn-ghost btn-block', href: 'https://konikoni5241.github.io/koninao/', text: '肌タイプ診断にもどる' }),
    ]));
    root.append(h('p', { class: 'disclaimer', text: DISCLAIMER }));
    root.append(h('p', { class: 'foot-small', text: '商品の紹介は選ぶときの目安で、効果を保証するものではありません。画像・商標は各メーカーのものです。' }));

    if (opts && opts.keep) {
      window.scrollTo(0, opts.y);
      const t = $(opts.focusId); if (t) t.focus({ preventScroll: true });
    } else {
      show('result');
      $('res-title').focus();
    }
  }

  function buildResult() {
    state.profile = getProfile();
    state.budOpen = false; state.budMsg = '';
    renderResult();
  }

  els.resBody.addEventListener('click', (e) => {
    if (e.target.closest('#retry-btn')) {
      state.base = null; state.sens = false; state.idx = 0; state.answers = []; state.profile = null;
      els.pickForm.reset();
      show('intro');
      $('intro-title').focus();
      return;
    }
    if (e.target.closest('#bud-toggle')) {
      state.budOpen = !state.budOpen;
      const btn = $('bud-toggle'), panel = $('bud-panel');
      btn.setAttribute('aria-expanded', state.budOpen ? 'true' : 'false');
      panel.hidden = !state.budOpen;
      return;
    }
    const opt = e.target.closest('[data-budget]');
    if (opt && state.profile) {
      const b = Number(opt.getAttribute('data-budget'));
      if (b === state.profile.budget) return;
      state.profile = Object.assign({}, state.profile, { budget: b });
      state.budMsg = '予算を〜' + yen(b) + 'に変えたで。基本の4つだけ入れ替わって、おまけはそのまま。';
      renderResult({ keep: true, y: window.scrollY, focusId: 'bud-status' });
    }
  });
  document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { show('start'); $('start-title').focus(); }));
})();
