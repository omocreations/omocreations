/* OMO Creations global theme controller. Theme writes are restricted to admin/super_admin users. */
import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore, doc, getDoc, onSnapshot, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const OMO_THEME_PROD = {apiKey:"AIzaSyA_JPUfHVotadGfntwk8qQXFp64pvDfTRI",authDomain:"fashion-46e5d.firebaseapp.com",projectId:"fashion-46e5d",storageBucket:"fashion-46e5d.firebasestorage.app",messagingSenderId:"408062284317",appId:"1:408062284317:web:eb905bce68926c10a0ecf4"};
const OMO_THEME_TEST = {apiKey:"AIzaSyD6VyO7C_cemrLvgPMnagncGql7KLaX91M",authDomain:"livetesting-e8938.firebaseapp.com",projectId:"livetesting-e8938",storageBucket:"livetesting-e8938.firebasestorage.app",messagingSenderId:"644473293859",appId:"1:644473293859:web:24aeffedc431bf5ee17596",measurementId:"G-H57DNKHXZQ"};
const OMO_THEME_USE_TEST = (()=>{try{const saved=localStorage.getItem('omo_environment');const local=['localhost','127.0.0.1'].includes(location.hostname);return saved==='light-test'||(local&&saved!=='production')}catch(_){return ['localhost','127.0.0.1'].includes(location.hostname)}})();
const OMO_THEME_NAMES = {'white-pink':'White & Pink','white-black':'White & Black','white-green':'White & Green'};
const OMO_THEME_KEY='omo_global_theme_cache';
function applyOmoTheme(theme){const safe=Object.hasOwn(OMO_THEME_NAMES,theme)?theme:'white-pink';document.documentElement.setAttribute('data-omo-theme',safe);try{localStorage.setItem(OMO_THEME_KEY,safe)}catch(_){};retintLegacyInlineAccents();return safe}
function retintLegacyInlineAccents(root=document){const theme=document.documentElement.getAttribute('data-omo-theme')||'white-pink';if(theme==='white-pink')return;const replacement=theme==='white-black'?'#111111':'#25834a';const oldColors=/#ff4da6|#e6398c|#ffb3d9|#fff0f6|#d94f88|#b8326b|rgba\(\s*255\s*,\s*77\s*,\s*166\s*,[^)]+\)/ig;const nodes=[];if(root.nodeType===1&&root.hasAttribute('style'))nodes.push(root);if(root.querySelectorAll)nodes.push(...root.querySelectorAll('[style]'));nodes.forEach(el=>{const value=el.getAttribute('style');if(value&&oldColors.test(value)){oldColors.lastIndex=0;el.setAttribute('style',value.replace(oldColors,replacement));oldColors.lastIndex=0;}})}
let themeDomObserver=null;function observeThemeDom(){if(themeDomObserver||!document.documentElement)return;themeDomObserver=new MutationObserver(records=>{const theme=document.documentElement.getAttribute('data-omo-theme');if(theme==='white-pink')return;records.forEach(record=>{if(record.type==='attributes'&&record.attributeName==='style')retintLegacyInlineAccents(record.target);else record.addedNodes&&record.addedNodes.forEach(node=>{if(node.nodeType===1)retintLegacyInlineAccents(node)})})});themeDomObserver.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['style']})}
observeThemeDom();
let initial='white-pink';try{initial=localStorage.getItem(OMO_THEME_KEY)||initial}catch(_){}applyOmoTheme(initial);

// Reuse the page's existing default Firebase app so this module observes the
// same signed-in session as the admin dashboard and does not create a second auth session.
const existingDefault=getApps().find(a=>a.name==='[DEFAULT]');
const app=existingDefault||initializeApp(OMO_THEME_USE_TEST?OMO_THEME_TEST:OMO_THEME_PROD);
const auth=getAuth(app),db=getFirestore(app),themeRef=doc(db,'system_settings','globalTheme');
let currentUser=null,isAuthorisedAdmin=false,themeUnsubscribe=null;

function ensureAdminControl(){if(!isAuthorisedAdmin||location.pathname.split('/').pop()!=='admin-dashboard.html'||document.getElementById('omo-theme-admin-control'))return;
 const nav=document.getElementById('sidebarNav');if(!nav)return;
 const section=document.createElement('div');section.className='nav-section';section.id='omo-theme-nav-section';
 section.innerHTML='<div class="nav-section-title">PREFERENCES</div><button class="nav-item" id="omo-theme-admin-control" type="button" aria-haspopup="dialog" aria-expanded="false"><i class="fas fa-palette"></i><span>Theme Settings</span></button>';
 const button=section.querySelector('#omo-theme-admin-control');
 const dialog=document.createElement('section');dialog.id='omo-theme-dialog';dialog.hidden=true;dialog.setAttribute('role','dialog');dialog.setAttribute('aria-label','Global website theme settings');
 dialog.innerHTML='<h3>Website Theme</h3><p>Choose a theme for everyone using OMO Creations.</p><button class="omo-theme-choice" type="button" data-theme="white-pink"><span class="omo-theme-swatch" style="background:linear-gradient(135deg,#fff 50%,#ff4da6 50%)"></span>White &amp; Pink</button><button class="omo-theme-choice" type="button" data-theme="white-black"><span class="omo-theme-swatch" style="background:linear-gradient(135deg,#fff 50%,#111 50%)"></span>White &amp; Black</button><button class="omo-theme-choice" type="button" data-theme="white-green"><span class="omo-theme-swatch" style="background:linear-gradient(135deg,#fff 50%,#25834a 50%)"></span>White &amp; Green</button><p class="omo-theme-status" aria-live="polite"></p><div class="omo-theme-actions"><button id="omo-theme-cancel" type="button">Cancel</button></div>';
 nav.appendChild(section);document.body.appendChild(dialog);button.addEventListener('click',()=>{dialog.hidden=!dialog.hidden;button.setAttribute('aria-expanded',String(!dialog.hidden));});dialog.querySelector('#omo-theme-cancel').addEventListener('click',()=>{dialog.hidden=true;button.setAttribute('aria-expanded','false')});
 dialog.querySelectorAll('[data-theme]').forEach(choice=>choice.addEventListener('click',async()=>{const status=dialog.querySelector('.omo-theme-status');const next=choice.dataset.theme;status.textContent='Saving theme…';dialog.querySelectorAll('[data-theme]').forEach(b=>b.disabled=true);try{await setDoc(themeRef,{theme:next,updatedAt:serverTimestamp(),updatedBy:currentUser.uid},{merge:true});applyOmoTheme(next);status.textContent=OMO_THEME_NAMES[next]+' selected. Updating all connected pages.';}catch(error){status.textContent='Could not save theme. Check Firebase permissions and connection.';console.error('OMO theme save failed',error)}finally{dialog.querySelectorAll('[data-theme]').forEach(b=>b.disabled=false);refreshSelectedTheme()}}));
 refreshSelectedTheme();
}
function refreshSelectedTheme(){const selected=document.documentElement.getAttribute('data-omo-theme')||'white-pink';document.querySelectorAll('#omo-theme-dialog [data-theme]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.theme===selected)))}

onAuthStateChanged(auth,async user=>{currentUser=user;if(themeUnsubscribe){themeUnsubscribe();themeUnsubscribe=null}isAuthorisedAdmin=false;
 if(user){try{const snap=await getDoc(doc(db,'users',user.uid));const role=snap.exists()?snap.data().role:null;isAuthorisedAdmin=role==='admin'||role==='super_admin'}catch(error){console.warn('OMO theme role check unavailable',error)}}
 ensureAdminControl();
 themeUnsubscribe=onSnapshot(themeRef,snap=>{if(snap.exists()){const data=snap.data();applyOmoTheme(data.theme||'white-pink');refreshSelectedTheme()}else{applyOmoTheme('white-pink')}},error=>console.warn('OMO global theme listener unavailable',error));
});
window.addEventListener('beforeunload',()=>{if(themeUnsubscribe)themeUnsubscribe()},{once:true});
