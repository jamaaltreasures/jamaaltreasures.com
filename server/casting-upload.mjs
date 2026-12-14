// Private casting portfolio uploads. Photos persist in the existing R2 bucket
// under casting-uploads/. Dedupe by filename and SHA-256 against the static
// page photos and everything already uploaded.
const STATIC_NAMES=new Set(["IMG_1523.jpg", "IMG_1526.jpg", "IMG_1530.jpg", "IMG_1531.jpg", "IMG_1533.jpg", "IMG_1535.jpg", "IMG_1536.jpg", "IMG_1541.jpg", "IMG_1546.jpg", "IMG_1549.jpg", "IMG_1554.jpg", "IMG_1557.jpg", "IMG_1569.jpg", "IMG_1572.jpg", "IMG_1579.jpg", "IMG_1588.jpg", "IMG_1614.jpg", "IMG_1620.jpg", "IMG_1633.jpg", "IMG_1640.jpg", "IMG_1672.jpg", "IMG_1673.jpg", "IMG_1675.jpg", "IMG_1680.jpg", "IMG_1688.jpg", "IMG_1698.jpg", "IMG_1711.jpg", "IMG_1712.jpg", "IMG_1716.jpg", "IMG_1718.jpg", "IMG_1719.jpg", "IMG_1720.jpg", "IMG_1725.jpg", "IMG_1728.jpg", "IMG_1738.jpg", "IMG_1743.jpg", "IMG_1746.jpg", "IMG_1753.jpg", "IMG_1755.jpg", "IMG_1756.jpg", "IMG_1767.jpg", "IMG_1770.jpg", "IMG_1771.jpg", "IMG_1774.jpg", "IMG_1782.jpg", "IMG_1784.jpg", "IMG_1792.jpg", "IMG_1794.jpg", "IMG_1796.jpg", "IMG_1797.jpg", "IMG_1798.jpg", "IMG_1799.jpg", "IMG_1800.jpg", "IMG_1801.jpg", "IMG_1802.jpg", "IMG_1803.jpg", "IMG_1804.jpg", "IMG_1805.jpg", "IMG_1806.jpg", "IMG_1807.jpg", "IMG_1808.jpg", "IMG_1809.jpg", "IMG_1812.jpg", "IMG_1816.jpg", "IMG_1817.jpg", "IMG_1833.jpg", "IMG_1834.jpg", "IMG_1854.jpg", "IMG_1865.jpg", "IMG_1869.jpg", "IMG_1872.jpg", "IMG_1873.jpg", "IMG_1874.jpg", "IMG_1879.jpg", "IMG_1881.jpg", "IMG_1888.jpg", "IMG_1889.jpg", "IMG_1893.jpg", "IMG_1902.jpg", "IMG_1905.jpg", "IMG_1906.jpg", "IMG_1920.jpg", "IMG_1922.jpg", "IMG_1951.jpg", "IMG_2049.jpg", "IMG_2057.jpg", "IMG_2167.jpg", "IMG_2230.jpg", "IMG_2239.jpg"]);
const STATIC_HASHES=new Set(["b8eb18c78a4444c820459c1c538cf934b0941d2637e9d884f3420aeb31a9e833", "4158676cb2063c78af344c16d56420e803b3a897c33296a46973657cd111e0ce", "b38b23902da6b10aa3a317325b4feb12f37c7dd3525f1129ee5c7ee06cfb0b4e", "848e5ccca24ab78f9342821ee082df6b2c2cccb75e285206d8df0884f0108c3d", "3eb0da051d566b5a503bd753f236757ef6a79bc1021f875566e0bd4db18f91eb", "bdd29dd9952ebe5941ee7d3716bb17afc9c7530bc328731f663bcb2a1ab1cfab", "995facef930bb345a41b811ba43fb9fbb16852e9ca18564db3ad9c392aa925ac", "600a5bbde0f27dd42da1c8d4140af170c5993a6ec769f708c6694e8340a93b06", "1e2f881896e81259c465a24388472bfeba5dadd2cc798d250d21a83e9afc591d", "5537bab317acf9e8fa1044ebb77272d15fc74776bc8a95104edebd97afaa6056", "8ebc1ebaa4d56fd352db932a860827049d273f6c063d7eae0bcc4733304fc511", "079410345edf7f7520eda9ff763fe9d60862709ffd6f5b406c521fcfde0af153", "aa39c64826e50843a82955e8c8c9560174af1cf8fdea1991a3232dd69ca89782", "80b20dbf4557617a0db58c32e87413f95b15b3297a683d8c4bbd29bd0fa63cfb", "10fd0d092485d8c5d8359c82871dc1b02846fb9d9ea2040bf3e0171ff59942c5", "ade29bfdfff5e0b7465723ae4438c98f2dd9133c134be3dcf900ce40a0bb8d59", "2e8a81c6ee621af68fd8c37f9d679ca6dfe0edf21679f1a105e830e3cf2c01b1", "2c8e273f98e9a36cd6085a4b454c8d2f064f8649bfbe56fb0f5ed062d673f405", "d723f90e565bbe863b90fdc16552d8583fd8e66a890e4d4d110f08343ce0daab", "3556f4a56cf09fcecf16b8bf4bfac773f75122dfb8ecde5c7c961041e62cf0a2", "8c518b42874dacea6a7a92f478e5222630dfeaecc9a4a349025a6056d3b7f24a", "78192bd2b55cd0ca6ab1aed303e5ad2ee606a5f3a1e9d80cd1d90c8a82cf9c1d", "664391bffb56fd189b78d980794b4f572683033784712d64de0825be14398d0a", "df5b817c784083a824aa232017bf808215feb66d837d45b4a79313f5f391bfe7", "8c9603e9e196f12e98453a1693ca8d61b1348ad6f951a61e88a92bbe02c011d4", "51d07086e735474bef8c92ee979d92ed3dca7ee5a5adc7550d50bb8cc8dc722e", "018eb99d35406f25ccbf7892dff4f5ef65d5815504aaaf17328db48e52ee17fc", "93bbdf5a272a8f64fe112d29e26087ba018fc6775a5c60085effa997351960ea", "d3ef45b2c6fd5c1839dcbf8ab4a577e0d65ffe5d8cf28f83fdee047d627076d5", "b002a10baa3a94452411fda6534366a59bdf29d16fa70ea88a59479e7c121d27", "ecd0897bb148c8a3d5d8b2ea131dcf77ce13bbc0548d9295afa48a75e68e648c", "7253eb86576d4313e13a75901d9cd15280dfd2156523537267ef9dfd1d81b911", "f4a2baedfc726d7c0feb4a79089fec42781712ac49c831748044442baf1cab9a", "6ff6375d43464ef507d936131edef89f486fdd8eff38cff4ea8e74ef7770cd22", "995e876acbf86c8f8225e66c3509dd508a616ad9b273b69182ca0bf34f44b036", "33c3eabcc6cdf5fb015b26c7f81902c77842ec10d2cd0fe5b45d06e00c0066f8", "84e36f8954401df662c9099a70d8a318fce7ca8aefdee586743702c12352f9c6", "80e9e8d3a96cd30eb60b1a92645ebe1fd54a0a1e2539073bc7687082b6002c91", "e3d88ff8bcfafe09650271f41fab0feb526571ec2ab097dac3c74955a9f019d8", "736220c9be2c4f04e4560fa79e944954df419eea486d42f98bfe4705aa637029", "87d7573980858a4ff4b1360efa53aa9eb9ec83b3d643fc230d1c742ae525ae37", "e67185223640e5080f63be80bd62750c10f961b8c409f1bb264ca9508e0ded3e", "cc67f10b09d27363e3fc2ecf093e8f42e947aa53c3583a689d4a1452107a6937", "d7836935a579ee4be6b5951ccf5045260d833be79378d599e41a9aad5a8c7f3b", "0324de5f8d77fa524026a143248f3e4e664b4cac0c69855e94ae1ee547f89bd4", "5c060056fa04e17ef797ebf76386022bcd477e8b195407fc5c70d680f3e13ccc", "38242d39fc38057f232e120194fa4c7f0d42923cce4abce487c2cf0392233629", "bdc52ad865d87e7482b90857bacc5959dafb9fed558391951d905b59a50ef8ac", "f0b8ba6ac23e6ab43ffbc3b29b1e76eeadb18c86ba37853bcc5bf1197988ef3f", "badbec5acbaf6c59c215c9b0cf456e8141200e34ea1c7da1cf02dffc65a6d9a7", "bd592711e1ff85aff88bded74f3ccef088596a88e13a7d6b502bca9d57432ee5", "bbd998c29321d4fede555af0789b1d5819799ef421add6593de47e73572e6f0d", "cbe652eb8cdf335533f2cddf490018bbaa1547d47e89c0e96fbaff02db980975", "df282eb1d7fd7812a53fa938e137dfb3c49628c66a820213b63d91391e396ed8", "92169d182d6b97b19c993e5e6bcd55f64df874c751c507e9c590522ec03b34fc", "6561b777bdeb8a5ffecfaea5814377f03fc3cf49b1b87cb696a03bd932055b91", "ed4ebb601f983452115480116e0f07a673caba4a65a4f7b7d37883f55c89e490", "7159000bd49b5155851e6a05a0aa5d2762504103e87fbaf4d6dc449e2373d580", "f88e04e213f40ef4f1e734a55ebe8ba593989014d3aa1ce92d4e1040e19f894c", "8807459a195b453a109be6624a3ef41a02e6a96922849fddd5ebf26e7e174c6d", "fee547536ec5ea6d793496701e2a95a30e757abe6ff78c1fe277a64f697b8b8c", "c6ce621788d6c40918c9474466810552026d34bb5646f3f4668619249c34ab32", "04ccf907b46eb5a27e40f942f2b391ad6528796bb15a2579f4390c3363101334", "41a23ad9ba6a691ffd05cdcf1ebbb46db07ce4d3b189a102102846d5b13036d7", "e4874f92a0378164d0c0b9728fa3df73cf426c92d11861d7b37f8125cd39ecdf", "485eb2eeb04e4a751572d372bc54930868b0c83e6417ba866bb15ad5c1950a86", "7363f89f7f5fd51cbdfafb4a5d38ac54fdeba761e2810c5b63900a020635316e", "f7645036c55c0be4b9a2cd37033b4031b2a84827e56d1b7f66704902453cb86d", "d334097190250bd13dbbc13fc60f49e0859904f2b1bcd3f0e5d5c0ae916d213b", "b94199e55636de9f417f1383195a241666451ad99c66a03ae72c8013362d1616", "2bbd25d4dbaaf3261954da428eaa93f04fc1c8b049de14b3c2da2e52696ea557", "b671566ebb2372ee9cf0bf0a5d6f720a814c618ea5970ec7b6483906819f739e", "22be7003fbcf1cf3e9569d4e0fe26c617d8d3c3dcce41e16c9c51bab1b0c1da9", "c2a82a68145f9a28e78956f9f6d53adc42dd727043c81a9c5b5078a21ac421e7", "237a803af7a2c5dcf96dc679f964602bb9993175bd0a46bd70021e54c994df05", "07630200745371052e54fc953d40710f02dd8cdbcbf61027cefbf7be938f3eab", "6cd759d823fc37b1e3c68f76d2937207b70fb8a2dd9484a60923a96d0bf46f94", "1ac494db4e275e9701da05a0ff64b86e3399dc51b70b14a8ed1a3006c39fa86e", "b840bbb32298fdf66e8a7934d739d66ee0be1b51a816c93b9fd63a12c160e7dc", "6365877aad69fa48da91e6d20b1273276baf829051664bc530866ab19c6d3abc", "b329d5f4015787c6f0747d0248f3399a3908db100e16b26bb5e9d91603147f46", "0d365c3706d91bfe28ed65770eae5c6311e91a11a4b19ccab75378734e5b0441", "0c1e83509937dfa93ac6f91fbd07afdb9e3c09f3032b76fe9783753a892dbabb", "c52b7e42c974461081124db50d7c6295dd39ad39d13fc0fe7814ec661364ce44", "3a182dda7dcbf44863281667927f8654b60165f73cd14e02471b8caa2a0bc282", "d769a11a8c234a7ed3be79c47fe512c011ca5f70c4ffb0c8e190d1a833af9584", "417b0c46dff296aabb36085e71997fecc1487a44a4fc68b9155fb5458cd24b6e", "69297a9c1ffccdd25fdfb4c95dbf4c9cbbe17fec72d157a94ffa63b32ef79452", "a35cef5ffd3a4ef9f7680ff515b4bd51607278720384ad50c4c834ca802c160b"]);
const CODE_SHA256='2f61659c32b88e0978e71023baf4fa0d90ca6f0ce3eccadbc5ba04b442da6ebd';
const PREFIX='casting-uploads/';
const TYPES={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/heic':'heic','image/heif':'heif'};
async function sha256Hex(data){
 const dig=await crypto.subtle.digest('SHA-256',data);
 return [...new Uint8Array(dig)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
function json(body,status=200){return new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}});}
async function listUploads(env){
 const out=[];let cursor;
 do{
  const page=await env.BUCKET.list({prefix:PREFIX,cursor,include:['customMetadata']});
  for(const o of page.objects)out.push({name:o.key.slice(PREFIX.length),sha256:o.customMetadata?.sha256||'',url:'/new-years-eve-casting/photo/'+encodeURIComponent(o.key.slice(PREFIX.length))});
  cursor=page.truncated?page.cursor:undefined;
 }while(cursor);
 out.sort((a,b)=>a.name.localeCompare(b.name));
 return out;
}
export async function castingHandler(request,env){
 const path=new URL(request.url).pathname;
 if(!path.startsWith('/new-years-eve-casting/'))return null;
 if(!env.BUCKET)return json({error:'storage unavailable'},503);
 if(path==='/new-years-eve-casting/photos.json'){
  if(request.method!=='GET')return json({error:'method'},405);
  return json({photos:await listUploads(env)});
 }
 if(path.startsWith('/new-years-eve-casting/photo/')){
  if(!['GET','HEAD'].includes(request.method))return json({error:'method'},405);
  const name=decodeURIComponent(path.slice('/new-years-eve-casting/photo/'.length));
  if(!/^[\w.() -]+$/.test(name)||name.includes('..'))return json({error:'bad name'},400);
  const obj=await env.BUCKET.get(PREFIX+name);
  if(!obj)return json({error:'not found'},404);
  return new Response(request.method==='HEAD'?null:obj.body,{headers:{'Content-Type':obj.httpMetadata?.contentType||'image/jpeg','Cache-Control':'public, max-age=31536000, immutable','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'}});
 }
 if(path==='/new-years-eve-casting/upload'){
  if(request.method!=='POST')return json({error:'method'},405);
  const form=await request.formData().catch(()=>null);
  if(!form)return json({error:'bad form'},400);
  const code=String(form.get('code')||'');
  if(await sha256Hex(new TextEncoder().encode(code))!==CODE_SHA256)return json({error:'bad code'},401);
  const file=form.get('file');
  if(!file||typeof file==='string')return json({error:'no file'},400);
  const name=file.name.split(/[\\/]/).pop().trim();
  if(!/^[\w.() -]+\.(jpe?g|png|webp|heic|heif)$/i.test(name))return json({error:'bad name'},400);
  if(file.size>30*1024*1024)return json({error:'too large'},413);
  const bytes=await file.arrayBuffer();
  const hash=await sha256Hex(bytes);
  if(STATIC_NAMES.has(name)||STATIC_HASHES.has(hash))return json({status:'duplicate',name});
  const existing=await listUploads(env);
  if(existing.some(p=>p.name===name||(p.sha256&&p.sha256===hash)))return json({status:'duplicate',name});
  const type=TYPES[file.type]||'image/jpeg';
  await env.BUCKET.put(PREFIX+name,bytes,{httpMetadata:{contentType:file.type||type},customMetadata:{sha256:hash}});
  return json({status:'added',name,url:'/new-years-eve-casting/photo/'+encodeURIComponent(name)});
 }
 return null;
}
