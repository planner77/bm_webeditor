// Fixed v1. Expected document and block are evaluated independently of ranking.
const doc=(docRef,title,...blocks)=>({docRef,title,rev:1,blocks:blocks.map(block=>
  typeof block==='string'?{type:'paragraph',text:block}:block)})

export const documents=[
  doc('cal','Sensor calibration','Calibration schedules apply to pressure probes.'),
  doc('ca','Maintenance','Certificate rotation takes place before the revocation window.'),
  doc('ko','복원 점검','보관본을 점검하고 복원한 다음 검증한다.'),
  doc('rival','Maintenance','Rotation crews maintain the external lighting schedule.'),
  doc('vi','Cẩm nang sản xuất',{type:'table',text:'Mã kho | Nhập kho | Số lượng tồn'}),
  doc('zh','连续性计划','记录备份验证与恢复流程。'),
  doc('ja','点検手順',{type:'image',text:'配電設備の温度センサー配置図'}),
  doc('long','Synthetic manual','abcxyz '.repeat(56)+'quartz-bearing flywheel and bearing seal'),
  doc('twin','복원 점검','작업대 점검표에 사진을 첨부한다.'),
  doc('picture','배관 현황',{type:'image',text:'북쪽 밸브와 압력계 위치'})
]
export const positives=[
  {query:'calibration',refs:['cal'],evidence:[['cal',-1]],needle:'calibration'},
  {query:'calibrations',refs:['cal'],evidence:[['cal',-1]],needle:'calibration'},
  {query:'certificat rotaton',refs:['ca'],evidence:[['ca',0]],needle:'Certificate rotation'},
  {query:'certificate rotation',refs:['ca'],evidence:[['ca',0]],needle:'Certificate rotation'},
  {query:'보관본',refs:['ko'],evidence:[['ko',0]],needle:'보관본'},
  {query:'보관본에서 복원',refs:['ko'],evidence:[['ko',0]],needle:'보관본'},
  {query:'복원 점검',refs:['ko','twin'],evidence:[['ko',-1],['twin',-1]],needle:'복원 점검'},
  {query:'so luong ton',refs:['vi'],evidence:[['vi',0]],needle:'Số lượng tồn'},
  {query:'Nhập kho',refs:['vi'],evidence:[['vi',0]],needle:'Nhập kho'},
  {query:'恢复流程',refs:['zh'],evidence:[['zh',0]],needle:'恢复流程'},
  {query:'温度センサー',refs:['ja'],evidence:[['ja',0]],needle:'温度センサー'},
  {query:'quartz-bearing flywheel',refs:['long'],evidence:[['long',0]],needle:'quartz-bearing flywheel'},
  {query:'북쪽 밸브',refs:['picture'],evidence:[['picture',0]],needle:'북쪽 밸브'}
]
export const negatives=['zzqv kxwp','', '？！🔒']
