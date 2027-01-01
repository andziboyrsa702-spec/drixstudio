export const studioKeys:Record<string,string>={
  r:"Record",s:"Split",v:"Select",c:"Cut",f:"Fit timeline",l:"Loop",b:"Bypass",m:"Marker",n:"Snap"
};
export const defaultKeys=Object.fromEntries(Object.keys(studioKeys).map(k=>[k,k]));
export function isKeyMap(value:unknown):value is Record<string,string> {
  if(!value||typeof value!=="object")return false;
  const keys=Object.keys(studioKeys).map(k=>(value as Record<string,string>)[k]);
  return keys.every(k=>typeof k==="string" && /^[a-z]$/.test(k)) && new Set(keys).size===keys.length;
}
