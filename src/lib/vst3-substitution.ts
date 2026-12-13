export type Vst3PluginDescriptor = {
  uid: string;
  name: string;
  vendor: string;
  category: string;
  format: "VST3";
  inputChannels: number;
  outputChannels: number;
  instrument: boolean;
  sidechain: boolean;
  platforms: string[];
  version?: string;
};
export type PluginRequirement = Pick<Vst3PluginDescriptor,"category"|"inputChannels"|"outputChannels"|"instrument"|"sidechain"|"platforms">;
export type PluginMatch = { plugin: Vst3PluginDescriptor; score: number; reasons: string[]; warnings: string[] };

export function scoreVst3Substitutions(requirement: PluginRequirement, installed: Vst3PluginDescriptor[]): PluginMatch[] {
  return installed
    .filter(plugin => plugin.format === "VST3" && plugin.uid && plugin.inputChannels >= 0 && plugin.outputChannels >= 0)
    .map(plugin => {
      let score = 0;
      const reasons: string[] = [];
      const warnings: string[] = [];
      if (plugin.category.toLowerCase() === requirement.category.toLowerCase()) { score += 40; reasons.push("Same functional category"); }
      else warnings.push("Different plugin category");
      if (plugin.instrument === requirement.instrument) { score += 20; reasons.push("Same instrument/effect role"); }
      else { score -= 30; warnings.push("Instrument/effect role differs"); }
      if (plugin.inputChannels >= requirement.inputChannels) { score += 10; reasons.push("Input channel layout is sufficient"); }
      else { score -= 25; warnings.push("Insufficient input channels"); }
      if (plugin.outputChannels >= requirement.outputChannels) { score += 10; reasons.push("Output channel layout is sufficient"); }
      else { score -= 25; warnings.push("Insufficient output channels"); }
      if (!requirement.sidechain || plugin.sidechain) { score += 10; if (requirement.sidechain) reasons.push("Sidechain support available"); }
      else { score -= 20; warnings.push("Required sidechain support is missing"); }
      const commonPlatform = requirement.platforms.some(platform => plugin.platforms.includes(platform));
      if (commonPlatform) { score += 10; reasons.push("Target platform supported"); }
      else { score -= 20; warnings.push("No shared platform listed"); }
      return { plugin, score: Math.max(0, Math.min(100, score)), reasons, warnings };
    })
    .filter(match => match.score > 0)
    .sort((a,b) => b.score-a.score || a.plugin.name.localeCompare(b.plugin.name));
}

export function validateVst3Catalog(value: unknown): Vst3PluginDescriptor[] {
  if (!Array.isArray(value)) throw new Error("Plugin catalog must be a JSON array.");
  const valid: Vst3PluginDescriptor[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const p = item as Record<string, unknown>;
    if (typeof p.uid !== "string" || typeof p.name !== "string" || typeof p.vendor !== "string" ||
        typeof p.category !== "string" || p.format !== "VST3" ||
        !Number.isInteger(p.inputChannels) || !Number.isInteger(p.outputChannels) ||
        typeof p.instrument !== "boolean" || typeof p.sidechain !== "boolean" ||
        !Array.isArray(p.platforms) || !p.platforms.every(x => typeof x === "string")) continue;
    valid.push({
      uid:p.uid,name:p.name,vendor:p.vendor,category:p.category,format:"VST3",
      inputChannels:p.inputChannels as number,outputChannels:p.outputChannels as number,
      instrument:p.instrument,sidechain:p.sidechain,platforms:p.platforms as string[],
      version:typeof p.version==="string"?p.version:undefined
    });
  }
  return valid;
}
