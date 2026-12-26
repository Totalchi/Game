/** Written by tools/music/beds.ts: the music under a conversation, by its first line. What is not here gets the plain one. */
const LISTS: Record<string, string> = {
  weight: `00ok6y5u5 00q0brc11 00s0ugnit 00znth1rn 016d97zml 01jgrtl2i 01tjc5bfr 02jc3sajo 02r0smjeb 03unoq557 0477a9kb6 049umy6pl 04mc8n13p 04u0ux1u1 05aplivfz 05m3sf2ky 05yt0ze5j 062hkmse4 0753ne0tr 07amjrnkv
07ejvcon8 07o3v6cf6 07p2nmbgn 07zmmk2va 08fmoxp1l 0a5dy60b5 0aje7pc49 0arowblss 0blbhwsjq 0blu8dxc4 0bm5q4h2p 0c1syssy8 0c61kl8t7 0djgh9sbs 0dyu0aipe 0edlf0pvf 0euknjd02 0fad3ihew 0fium2hdv 0fs6lwpe7
0glnl7eju 0grxsghv0 0hza46c58 0hzpf8c19 0i4pqz7tj 0j9v7u22z 0l4m2zdpk 0lprscorn 0mfmk5gw0 0mqs3suwv 0msb0mpna 0my7na2kb 0n0kuzfil 0nde718qa 0nwf57kno 0o2tf5if7 0p78xpkqn 0pskc6czd 0rdbph6hi 0rjwh0bgg
0rwy0np6n 0spdcpd8b 0ssq0lkqx 0su6epf4v 0w6f990zp 0x95ji9zi 0z1qmxfb9 0z9q99hg1 0zsrxg4u8 0ztxsbpqy 104z3aq11 11ypt5eu7 13b44uxbw 13posg7ag 146xylkvp 14na4o9aw 14nysgyw7 14o71zpph 14zvh97rz 15ua6fsmx
16cbpsg4f 172xyd4dj 189vluikx 18d98odks 199gk4img 19ruk93g3 1afub9bmo 1b3d0yeiu 1bfg6r31p 1cimr7u0z 1cu2tf31e 1cxxp530n 1e49hfv1v 1e8mhmdyu 1e92zcu8a 1g0a5p04t 1g1ribje9 1grohjc5y 1gya8o78x 1gz6etoob
1hkfbecwi 1hwizu4q6 1i8dbjoan 1inlad4mh 1izn7vu8e 1jn2goifp 1ktfos4ti 1kw1vl4e3 1lcqza0fi 1ll1r0m0c 1lpqryozc 1lxitdica 1m17a6r31 1mfgsx2vc 1o6ppgi1c 1onfl9pw4 1opatczjg 1q8mae1i4 1r79nqn5r 1r9rfzfa8
1rpvcyvn4 1rq5lbrxd 1s0lihoit 1sgvap25s 1shmkzfqo 1slm8xsk1 1txielzay 1u61yaqa4 1uvh1w75o 1vjzjsgvg 1wbxtcgtv 1wg3bocj7 1wk3pukv0 1x8y5jyke 1ykr3q3nq`,
  window: `009rb9d6k 00bc7zbqf 010hcyou8 02wqizy4a 036i864wp 03uxmrwv5 06nhoavqj 0784b6nfp 07hqvwiti 08pilazkw 092go5g7a 09gk9hbaa 09q053aad 0bse2fspa 0cqb2g5fq 0dchow96c 0dov39o8q 0flbsz4xp 0frpz5h03 0gl4w1axl
0h5yy0hcq 0i6drlb2d 0idznsrvo 0il23sqcc 0k9gkpb83 0o1xvig3o 0oawcb49z 0ozsoycm6 0sdcsth3s 0urveiw24 0w3fbtc0w 0wnnm5wvi 0wr7d2xd1 0wviamni2 0xakj40en 0xl7bmth7 0z2b5i5or 10gjal79n 10tuqzp2o 11rsoo2ux
121jku95t 125ywc6gp 16bs1udjx 16pd7w77f 176x3xqk1 17nmw546a 17wo39nms 17z9w0u49 18vh6z0ku 19aq09rtn 1a4lmjthg 1aiw05oyt 1b10ffmxc 1b58crlyf 1bwngr6fv 1dujo18wr 1ehou5lfg 1ezxw02pv 1f0k4w9jh 1i8lh8352
1kde24j1j 1khvh6hv3 1kvz0c5xl 1mmhgvb33 1n0q1ggpa 1oo2vwff6 1ot8lxnz4 1q8eap2z0 1qfoncc23 1qpeod7ni 1qrt1s3il 1rbspfs4p 1ru1rrk8z 1s7fwg1oc 1tm72tkzg 1w6hnbhfi 1wl9a2ia6 1wtd8ct73 1y0op3pjn 1yomkswcx`,
  warmth: `009escojn 00j24o1ns 00wdpvg19 02sf4ztdl 03dh14tvb 03z0bq1k2 04e93bqw5 051fw9eo4 065ruujgt 06dwp2gao 06ngly39t 07tg4df3c 085fvzeyu 0862daj7r 08k3v0dzg 09e1ial33 0abf7o6n8 0c9y3ntcg 0ch89l7ry 0crrbvvwz
0dmhe86nr 0dmww8hwr 0drj964jw 0e3x5taff 0eablpd5o 0ebnfjnf1 0fuuimoqf 0g9hyxkxe 0gbf3qq48 0gcx45x6i 0hjsn1sd0 0jqnzpcf5 0jva8se3k 0kayipkrr 0km36wdx7 0kq1byg45 0kzx7j040 0l80ofu8r 0lndnpbs4 0m26ocd4q
0m54p9zgk 0mk1o3ul5 0n35s6pt8 0n4ymzyu9 0niicq124 0ogpqjhgz 0p8l95bvw 0pg58ednw 0pn1zbsw7 0qc2d7dha 0qfaa8dwb 0r9o5hs44 0s7s8wno8 0sf1nurp5 0thncq16o 0ucn400aj 0unnynhbc 0y4m9xipl 0zn74r4jh 104dpki3p
10v48w5i1 113x5z280 116ohhy7j 11hkm47py 12mpsjdjz 133g5k4vl 13l5ojtin 13qr8o4e6 14655msfd 14yn2qi6h 150evhg0x 153zohw4q 16z00ascv 189yss4iq 18o186sop 192ud30bl 1agxu2fxb 1anllzcwf 1bjpb9k45 1dn8qkmon
1dpbk46me 1fmxo5u9l 1guwc1517 1gyp8x803 1h1e7l5po 1hjqso025 1hr3o4yag 1hyshlar2 1iljrmi1t 1itxhdjyc 1j1qpbzkb 1jmaf1j9c 1joxbjrwm 1k7izads7 1k8f198dx 1kcdbjhnf 1kvmif11i 1lccivsnl 1mnui0wkm 1np3weufm
1omc8bfqi 1omdl6xp2 1ozvsy42l 1pbjxeh49 1qfjhtqnm 1qmdr7zey 1s742vr6r 1siri5bv4 1svlkg296 1t1onkaqs 1t2xuxo9f 1tai21rsl 1tgrrqvbg 1tm9g2rzf 1u52fyqxt 1u6cn6ieg 1uqc5l634 1x6phkzo2 1xi70kehv 1yi7d6tl2`,
};
export const BEDS: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(LISTS).flatMap(([bed, ids]) => ids.split(/\s+/).map((id) => [id, bed])));
