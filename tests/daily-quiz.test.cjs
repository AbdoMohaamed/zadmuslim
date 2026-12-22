const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

test('admin adds a question, publishes it, then restores the rotation', async () => {
    const html = fs.readFileSync('admin.html', 'utf8');
    const { window } = new JSDOM(html, { runScripts: 'outside-only' });
    const id = 'custom_12345678901234567890';
    const writes = [];
    const db = {
        ref(path) {
            return {
                once: async () => ({ val: () => null, forEach() {} }),
                push: () => ({ key: id.slice(7) }),
                child: key => db.ref(path + '/' + key),
                set: async value => { writes.push({ path, value }); }
            };
        }
    };
    const scriptStart = html.indexOf("        const quizForm =");
    const scriptEnd = html.indexOf('        // Clock in mockup', scriptStart);
    try {
        window.db = db;
        window.ISLAMIC_QUIZ_QUESTIONS = [{ id:'q1', question:'Bundled question' }];
        const load = window.eval(html.slice(scriptStart, scriptEnd) + '\nloadAdminQuiz');
        await load();
        const form = window.document.getElementById('quiz-add-form');
        for (const [index, input] of [...form.querySelectorAll('input')].entries()) input.value = 'Text ' + index;
        form.querySelector('select').value = '1';
        form.querySelector('textarea').value = 'Explanation';
        const flush = () => new Promise(resolve => setImmediate(resolve));
        const submit = node => node.dispatchEvent(new window.Event('submit', { cancelable:true }));
        submit(form);
        await flush();
        assert.equal(writes[0].path, 'quiz_questions/' + id);
        assert.equal(writes[0].value.correctIndex, 1);
        const choice = window.document.getElementById('quiz-home-choice');
        const homeForm = window.document.getElementById('quiz-home-form');
        choice.value = id;
        submit(homeForm);
        await flush();
        choice.value = '';
        submit(homeForm);
        await flush();
        assert.deepEqual(writes.slice(1), [
            { path:'quiz_home_question', value:id },
            { path:'quiz_home_question', value:null }
        ]);
    } finally {
        window.close();
    }
});

test('admin still loads bundled questions when Firebase denies the custom bank', async () => {
    const html = fs.readFileSync('admin.html', 'utf8');
    const { window } = new JSDOM(html, { runScripts: 'outside-only' });
    const scriptStart = html.indexOf('        const quizForm =');
    const scriptEnd = html.indexOf('        // Clock in mockup', scriptStart);
    try {
        window.ISLAMIC_QUIZ_QUESTIONS = [{ id: 'q1', question: 'Bundled question' }];
        window.db = {
            ref: path => ({
                async once() {
                    if (path === 'quiz_questions') throw new Error('PERMISSION_DENIED');
                    return { val: () => 'q1' };
                }
            })
        };
        const load = window.eval(html.slice(scriptStart, scriptEnd) + '\nloadAdminQuiz');
        await load();
        const choice = window.document.getElementById('quiz-home-choice');
        assert.equal(choice.value, 'q1');
        assert.equal(choice.disabled, false);
        assert.equal(window.document.querySelector('#quiz-add-form button').disabled, true);
        assert.match(window.document.getElementById('quiz-admin-status').textContent, /quiz_questions/);
    } finally {
        window.close();
    }
});

test('daily questions rotate while a shared question and its answer stay open', () => {
    const day = 20000;
    let clock = day * 86400000;
    const html = fs.readFileSync('index.html', 'utf8');
    const source = ['quiz-data', 'daily-quiz'].map(name => fs.readFileSync('assets/js/' + name + '.js', 'utf8')).join('\n');
    function open(query = '') {
        const {window} = new JSDOM(html, {url: 'https://zad.test/' + query, runScripts: 'outside-only', pretendToBeVisual: true});
        window.Date.now = () => clock;
        window.HTMLElement.prototype.scrollIntoView = () => {};
        window.eval(source);
        return window;
    }
    const home = open();
    const friend = open('?quiz=q1#daily-quiz');
    try {
        const question = '#daily-quiz-question';
        const option = '#daily-quiz-options button';
        const today = home.document.querySelector(question).textContent;
        assert.equal(friend.document.querySelector(question).textContent, today);
        friend.document.querySelector(option).click();
        assert.equal(friend.document.querySelectorAll(option + ':disabled').length, 4);
        clock += 86400000;
        for (const window of [home, friend]) window.dispatchEvent(new window.Event('pageshow'));
        assert.notEqual(home.document.querySelector(question).textContent, today);
        assert.equal(friend.document.querySelector(question).textContent, today);
        assert.equal(friend.document.querySelectorAll(option + ':disabled').length, 4);
    } finally {
        home.close();
        friend.close();
    }
});

test('home shows the published question and keeps answers separate after a new selection', async () => {
    const html = fs.readFileSync('index.html', 'utf8');
    const source = ['quiz-data', 'daily-quiz'].map(name => fs.readFileSync('assets/js/' + name + '.js', 'utf8')).join('\n');
    const id = 'custom_12345678901234567890';
    let selection = id;
    const item = { question: 'Managed question', options: ['One','Two','Three','Four'], correctIndex: 1, explanation: 'Two is correct.' };
    const open = query => {
        const { window } = new JSDOM(html, { url: 'https://zad.test/' + query, runScripts: 'outside-only', pretendToBeVisual: true });
        window.HTMLElement.prototype.scrollIntoView = () => {};
        window.FIREBASE_CONFIG = { databaseURL: 'https://example.firebaseio.com' };
        window.AbortSignal = AbortSignal;
        window.fetch = async url => ({ ok:true, json:async () => url.pathname.endsWith(id + '.json') ? item : selection });
        window.eval(source);
        return window;
    };
    const home = open('');
    const friend = open('?quiz=' + id + '#daily-quiz');
    const flush = () => new Promise(resolve => setImmediate(resolve));
    try {
        await flush();
        assert.equal(home.document.querySelector('#daily-quiz-question').textContent, item.question);
        assert.equal(friend.document.querySelector('#daily-quiz-body').hidden, false);
        home.document.querySelector('#daily-quiz-options button').click();
        selection = 'q2';
        home.dispatchEvent(new home.Event('pageshow'));
        await flush();
        assert.notEqual(home.document.querySelector('#daily-quiz-question').textContent, item.question);
        assert.equal(home.document.querySelectorAll('#daily-quiz-options button:disabled').length, 0);
        assert.equal(friend.document.querySelector('#daily-quiz-question').textContent, item.question);
    } finally {
        home.close();
        friend.close();
    }
});

test('dismiss only after answering, persist across reload, restore on next quiz day',()=>{
 const html=fs.readFileSync('index.html','utf8');
 const source=['quiz-data','daily-quiz'].map(name=>fs.readFileSync('assets/js/'+name+'.js','utf8')).join('\n');
 let clock=20000*86400000;
 const saved={};
 for(let i=0;i<2;i++){
  const {window:w}=new JSDOM(html,{url:'https://zad.test/',runScripts:'outside-only',pretendToBeVisual:true});
  try{
   Object.assign(w.localStorage,saved);
   w.Date.now=()=>clock;
   w.eval(source);
   const get=id=>w.document.getElementById('daily-quiz'+id);
   if(!i){
    assert.equal(get('-dismiss'),null);
    get('-open').click();
    get('-options').querySelector('button').click();
    assert.equal(get('').hidden,false);
    get('-dismiss').click();
    Object.assign(saved,w.localStorage);
   }
   assert.equal(get('').hidden,true);
   if(i){
    clock+=86400000;
    w.dispatchEvent(new w.Event('pageshow'));
    assert.equal(get('').hidden,false);
    assert.equal(get('-dismiss'),null);
   }
  }finally{w.close();}
 }
});
