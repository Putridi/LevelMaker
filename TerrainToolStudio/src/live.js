/* --- woodland settings that redraw while the slider is dragged --- */
// Density and size only change the planting, so the trees can be sown again without reshaping the ground.
let regrow=0;
function woodNote(f){
  const types=new Map(foliage.types.map(t=>[t.id,t.name])),all=forestTrees();let big=0,small=0;
  for(const p of all){const n=types.get(p[2]);if(n===TREES.bush[0]||n===TREES.grass[0])small++;else big++}
  const full=features.forests.reduce((n,o)=>{const ha=areaOf(forestOutline(o))/10000;return[n[0]+ha*o.density,n[1]+ha*(o.under+o.grass)]},[0,0]);
  const over=[full[0]>WOOD_LIMIT&&'trees',full[1]>UNDER_LIMIT&&'bushes and grass'].filter(Boolean);
  return`In all woods now: ${big.toLocaleString()} trees, ${small.toLocaleString()} bushes and grass.`+(over.length?` The ${over.join(' and the ')} are at their limit, so they are spread more thinly: raising them further changes nothing.`:'');
}
function resow(note,f){
  if(regrow)return;
  regrow=requestAnimationFrame(()=>{regrow=0;woodKey='';plantVersion++;note.textContent=woodNote(f);schedule()});
}
function growSlider(f,note,text,min,max,step,k,unit=''){
  const i=el('input',{type:'range',min,max,step}),b=el('b');i.value=f[k];b.textContent=+(+f[k]).toFixed(2)+unit;let held=false;
  i.oninput=()=>{if(!held){pushUndo();held=true}f[k]=+i.value;b.textContent=i.value+unit;if(f.under>0)treeType('bush');if(f.grass>0)treeType('grass');resow(note,f)};
  i.onchange=()=>{held=false;touch();foliageInfo();featureInfo()};
  return el('label',{},el('span',{textContent:text}),i,b);
}

