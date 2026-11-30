import AsyncStorage from "@react-native-async-storage/async-storage";
export type ActionStatus="pending"|"inProgress"|"done";
export type ActionPriority="Alta"|"Média"|"Baixa";
export interface ActionTask { id:string; title:string; pillar:string; priority:ActionPriority; dueDate:string; notes:string; status:ActionStatus; createdAt:string; updatedAt?:string; }
const KEY="@eco_action_plan"; let memory:ActionTask[]=[];
function valid(v:unknown):ActionTask[]{if(!Array.isArray(v))return [];return v.filter((t):t is ActionTask=>!!t&&typeof t==="object"&&typeof t.id==="string"&&typeof t.title==="string"&&typeof t.pillar==="string"&&["Alta","Média","Baixa"].includes(t.priority)&&["pending","inProgress","done"].includes(t.status)&&typeof t.createdAt==="string");}
export const ActionPlanService={
async getTasks():Promise<ActionTask[]>{try{const raw=await AsyncStorage.getItem(KEY);if(raw!==null){memory=valid(JSON.parse(raw));return memory;}}catch(e){console.warn("Eco Ação read",e);}return memory;},
async save(tasks:ActionTask[]):Promise<boolean>{memory=tasks;try{await AsyncStorage.setItem(KEY,JSON.stringify(tasks));return true;}catch(e){console.warn("Eco Ação save",e);return false;}},
async add(t:ActionTask){return this.save([t,...(await this.getTasks()).filter(x=>x.id!==t.id)]);},
async update(t:ActionTask){return this.save((await this.getTasks()).map(x=>x.id===t.id?t:x));},
async remove(id:string){return this.save((await this.getTasks()).filter(x=>x.id!==id));}
};
