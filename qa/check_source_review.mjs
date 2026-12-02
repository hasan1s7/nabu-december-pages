import assert from 'node:assert/strict';
import {mediaURL,observations,review,validMedia} from '../reading/source-review.mjs';
const url=mediaURL('https://youtu.be/abcdefghijk?t=5');
assert.equal(url,mediaURL('https://www.youtube.com/watch?v=abcdefghijk&t=5'));
function snapshot(origin,goal,starts){
  const records=starts.map(start=>({status:'applied',event:{type:'media_saved',url,title:'Example',language:'ko',start,end:start+5,origin,intent:'both',goal}}));
  assert(validMedia(records[0].event));
  return observations({eventLog:records,attempts:{}},[]);
}
const cohort=new Map([['a',snapshot('independent','alphabet',[0,0,10])],['b',snapshot('recommended','alphabet',[0])],['c',snapshot('independent','rhythm',[10])]]);
let r=review(cohort,2).find(r=>r.label==='0–5 s');
assert.deepEqual([r.learners,r.independent,r.recommended,r.sourceDemand,r.mediaReview,r.lessonReview,r.tried],[2,1,1,2,true,true,0]);
assert(!review(cohort,3)[0].mediaReview);
assert(!review(cohort,2).find(r=>r.label==='10–15 s').lessonReview);
const source={sourceId:'a',revision:'1',anchor:'x',language:'he'},c={id:'a',source,language:'he',title:'A',passage:{before:'',target:'תה',after:'.'}};
const state={eventLog:[{status:'applied',event:{type:'save',source,saved:true,at:100}}],attempts:{early:{source,openedAt:50,status:'completed',evidenceEligible:true,correct:true},assisted:{source,openedAt:101,status:'completed',evidenceEligible:false,correct:true}}};
let [row]=observations(state,[c]);assert(row.tried);assert(!row.outcome);
state.attempts.fresh={source,openedAt:103,status:'completed',evidenceEligible:true,correct:false};
assert.equal(observations(state,[c])[0].outcome,'incorrect');
state.eventLog.push({status:'applied',event:{type:'save',source,saved:false,at:110}});assert.equal(observations(state,[c]).length,0);
console.log('Passed provenance, threshold, goal, segment, denominator and removal checks.');
const mediaEvents=['recommended','independent'].map((origin,i)=>({status:'applied',event:{type:'media_saved',url,title:'One video',language:'es',start:i*5,end:i*5+5,intent:'interest',origin}}));
const exposed=observations({eventLog:mediaEvents,attempts:{}},[]);
assert(review(new Map([['one',exposed]]),1).every(r=>!r.mediaReview));
