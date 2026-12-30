import assert from 'node:assert/strict';
import test from 'node:test';
import { createFactSelector } from './retrieval.ts';

const studies = Array.from({ length: 50 }, (_, i) => ({ slug: 'project-' + (i + 1), title: 'Project ' + (i + 1) }));
const fact = (en: string, id = en) => ({ en, id });
const knowledge = {
  'profile.contact': fact('Contact Hafidz'),
  'piko.identity': fact('I’m Piko'),
  ...Object.fromEntries(studies.flatMap(({ slug, title }) => ['', '.stack', '.detail', '.status'].map(suffix =>
    ['project.' + slug + suffix, fact(title + suffix)]))),
  'channel.raku': fact('Raku (AR): Museum guide', 'Raku (AR): Panduan museum'),
  'exp.studio': fact('Horizon (Studio): Illustrator', 'Horizon (Studio): Ilustrator'),
};
const select = createFactSelector(knowledge, studies);

test('small catalogs preserve every fact', () => {
  const small = createFactSelector({ 'profile.contact': fact('Email'), 'exp.example': fact('Work') }, []);
  assert.deepEqual(small({ question: 'Hi', history: [] }), { 'profile.contact': 'Email', 'exp.example': 'Work' });
});

test('bounded bilingual retrieval keeps multiple named projects together and resolves follow-ups', () => {
  for (const question of ['Compare Project 49 and project-50', 'Apa perbedaan Project 49 dan Project 50?']) {
    for (const query of [{ question, history: [] }, { question: 'Apa stack keduanya?', history: ['Project 8', question] }]) {
      const facts = select(query);
      assert(Object.keys(facts).length <= 26);
      assert.equal(facts['profile.contact'], 'Contact Hafidz');
      assert.equal(facts['piko.identity'], 'I’m Piko');
      assert.equal(facts['project.project-49.stack'], 'Project 49.stack');
      assert.equal(facts['project.project-50.detail'], 'Project 50.detail');
    }
  }
});

test('channel and experience matches use translated descriptions and titles', () => {
  const facts = select({ question: 'Ceritakan panduan museum dan Horizon', history: [] });
  assert.equal(facts['channel.raku'], knowledge['channel.raku'].en);
  assert.equal(facts['exp.studio'], knowledge['exp.studio'].en);
});
