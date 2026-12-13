// Run ONLY using the Firestore emulator. No production writes.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,writeBatch,deleteDoc} from 'firebase/firestore';
if(!process.env.FIRESTORE_EMULATOR_HOST)throw Error('Start Firestore emulator; refusing production.');
const env=await initializeTestEnvironment({projectId:'demo-aervyx',firestore:{rules:readFileSync('firestore.rules','utf8')}});
const a=env.authenticatedContext('alice').firestore(),b=env.authenticatedContext('bob').firestore(),admin=env.authenticatedContext('moderator',{admin:true,email_verified:true}).firestore(),guest=env.unauthenticatedContext().firestore();
try{
 await env.clearFirestore();
 await assertSucceeds(setDoc(doc(a,'members','alice'),{displayName:'Alice',avatar:'mint',created:1}));
 await assertFails(setDoc(doc(a,'members','alice'),{displayName:'Alice',avatar:'mint',created:1,role:'admin'}));
 await assertFails(getDoc(doc(b,'members','alice')));
 await assertFails(getDoc(doc(admin,'members','alice')));
 const note={title:'Private',body:'test',folderId:null,courseId:null,lessonId:null,version:1,created:1,updated:1};
 await assertSucceeds(setDoc(doc(a,'members','alice','notes','n1'),note));
 await assertFails(getDoc(doc(b,'members','alice','notes','n1')));
 await assertFails(setDoc(doc(b,'members','alice','notes','n1'),note));
 await assertFails(setDoc(doc(a,'members','alice','answers','q1'),{choice:0}));
 await assertSucceeds(setDoc(doc(a,'members','alice','answers','q1'),{choice:1}));
 const p={uid:'alice',text:'Feedback',rating:5,consent:1,status:'pending',version:1,created:1,author:'Alice'};
 const pending=doc(a,'feedbackPending','f1');
 await assertSucceeds(setDoc(pending,p));await assertFails(getDoc(doc(guest,'feedbackPending','f1')));
 await assertFails(getDoc(doc(b,'feedbackPending','f1')));
 await assertFails(setDoc(doc(a,'feedbackPublic','f1'),{text:p.text,rating:5,created:1,author:'Alice'}));
 const batch=writeBatch(admin);batch.update(doc(admin,'feedbackPending','f1'),{status:'approved',version:2});batch.set(doc(admin,'feedbackPublic','f1'),{text:p.text,rating:5,created:1,author:'Alice'});
 await assertSucceeds(batch.commit());await assertSucceeds(getDoc(doc(guest,'feedbackPublic','f1')));
 const del=writeBatch(a);del.delete(doc(a,'feedbackPending','f1'));del.delete(doc(a,'feedbackPublic','f1'));await assertSucceeds(del.commit());assert.equal((await getDoc(doc(guest,'feedbackPublic','f1'))).exists(),false);
 console.log('OK: private data isolation, admin isolation, role escalation denied, quiz validation, feedback moderation and withdrawal.');
}finally{await env.cleanup();}
