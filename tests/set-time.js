module.exports=async(p,id,value)=>{
 await p.click(id)
 const parts=p.locator('#settingPicker input')
 for(const [i,part] of value.split(':').entries())await parts.nth(i).fill(part)
 await p.click('#settingPicker [data-set]')
}
