// Each roll draws the given name and family name together from one pool.
// A slash separates gendered surname forms in the same order as the faces.
const bank=[
 [54,
  'Matthias Henrik Stefan Johannes Florian Niklas Jan Moritz Jakob Albrecht Johann Hans Wolfgang Rainer Karl Armin Felix Konrad Dietrich Bastian Benedikt Elias Falk Paul Lukas Friedrich Leon Erik Karlheinz Axel Marlon Hannes Otto Kilian Tobias Simon',
  'Klara Johanna Jutta Frieda Ada Paula Miriam Anja Verena Marlene Hanna Lotta Gesa Helena Elke Lina Greta Franziska Luise Amelie Charlotte Annika Ilse Astrid Thea Meike Karla Emilia Nora Elke Elisabeth Katja Antje Mathilde',
  'Wolf Klein Köhler Hoffmann Hartmann Baumann Schäfer Vogel Fischer Schneider Weiß Schulz Kern Schäffer Weber Wagner Brandt Kramer Beck Keller Koch Kaufmann Bender König Riedel Jäger Krüger Meyer Schneider Busch Ludwig Voss Schubert Schäfer Engel Fuchs Haas Rauch Dorn Heller Berg Schwarz Stahl Winter Schmitt Rothe Adler Schütz Krämer Ritter Roth Zimmermann'],
 [15,
  'Tobias Maximilian Valentin Gabriel Johannes Andreas Michael Jakob Lukas Thomas Florian Severin Lorenz Moritz Yannick Silvan Urs Kilian Stefan',
  'Leonie Julia Nina Laura Lena Marlies Sophia Eva Aurelia Lisa Leonora Clara Amalia Livia Anna Corina Bettina Heidi Theresa',
  'Gruber Hofer Baumgartner Huber Eberle Steiner Felder Berger Auer Reiter Egger Weiss Bär Schmid Brunner Furrer Zeller Wenger Seiler Leitner Mayr Hess Hauser'],
 [9,
  'Niels Mads Lars Søren Erik Sander Emil Frederik Torben Henrik Sven Arvid Björn Leif Knut Magnus',
  'Inga Astrid Sigrid Maja Frida Liv Ebba Freja Elise Ingrid Runa Alma Karen Linnea',
  'Bergström Lindholm Sørensen Knudsen Thomsen Andersen Nielsen Jørgensen Nyberg Lindgren Dahl Holm Sandberg Vik Larsen Hansen'],
 [9,
  'Jan Tomáš Pavel Jakub Václav Jiří Martin Matěj Karel Lukáš Daniel Petr Šimon Josef Marek Ondřej',
  'Klára Petra Adéla Jana Tereza Zuzana Helena Věra Lucie Eliška Barbora Aneta Karolína Eva',
  'Novák/Nováková Svoboda/Svobodová Dvořák/Dvořáková Černý/Černá Urban/Urbanová Procházka/Procházková Veselý/Veselá Kučera/Kučerová Horák/Horáková Mareš/Marešová Král/Králová Beneš/Benešová'],
 [8,
  'Adam Michał Paweł Jakub Jan Tomasz Mikołaj Łukasz Piotr Kamil Stanisław Aleksander Szymon Marek',
  'Anna Natalia Ewa Joanna Zofia Aleksandra Marta Katarzyna Alicja Zuzanna Magdalena Maria Oliwia Agata',
  'Nowak Zieliński/Zielińska Wiśniewski/Wiśniewska Kowal Wójcik Kowalski/Kowalska Kamiński/Kamińska Mazur Dąbrowski/Dąbrowska Piotrowski/Piotrowska Nowicki/Nowicka Dudek'],
 [5,
  'András Ádám Áron Gábor Péter István Attila László Balázs Márton Dániel Bence József',
  'Anna Eszter Júlia Lilla Réka Hanna Zsófia Katalin Nóra Emese Judit Dóra Ágnes',
  'Kovács Nagy Szabó Tóth Varga Kiss Molnár Németh Farkas Balogh Horváth Vörös']
].map(([weight,...parts])=>[weight,...parts.map(words=>[...new Set(words.split(' '))])])
export function rollName(gender,previous='',rand=Math.random){
 const pick=pool=>pool[Math.floor(rand()*pool.length)]
 for(let attempt=0;attempt<10;attempt++){
  let n=rand()*100
  const row=bank.find(([weight])=>(n-=weight)<0)||bank[0]
  const surname=pick(row[3]).split('/')
  const name=pick(row[gender?2:1])+' '+(surname[gender]||surname[0])
  if(name!==previous&&name.length<=24)return name
 }
 const options=bank[0][gender?2:1]
 return options.find(first=>first+' Wolf'!==previous)+' Wolf'
}

// Field names are independent of the chosen face or gender. Draw from a
// shuffled deck so a player looking for a call can hear every one once.
const callsigns=[
 'Adler Asche Blitz Brand Dorn Donner Eisenhart Eisenwolf Falke Fährte Frost Fuchs Geist Grau Graf Habicht Hirsch Höllenhund Jäger Klinge Krähe Luchs Marder Morgenrot Nachtalb Nachtigall Nebel Nordwind Pech Rabe Rotfuchs Schatten Schiefer Schnee Speer Späher Stahl Steinadler Sturm Tann Wolf Wotan',
 'Ask Baldr Berserk Bifröst Björn Dagr Eir Embla Fenrir Freki Freyja Garm Geri Grímr Hati Hel Hrafn Huginn Jarl Jötunn Kári Magni Muninn Nótt Rúnar Saga Seiðr Sigyn Skaði Skald Sköll Sleipnir Sól Surt Svalinn Týr Ulf Vargr Víðarr Völva Ymir',
 'Anchor Badger Blackbird Blackthorn Cairn Cinder Coldwire Copper Crow Deadlight Echo Ember Flint Ghost Grim Harrow Haze Hollow Hound Ironclad Jackal Knell Lantern Latch Lynx Moth Nightfall Nomad Northstar Omen Onyx Pike Pilgrim Rook Rust Sable Shade Shiver Shrike Slate Specter Static Thorn Vesper Warden Watcher Wraith'
].flatMap(names=>names.split(' '))
export function callsignDeck(rand=Math.random){
 const stack=[]
 return function roll(previous=''){
  if(!stack.length){
   stack.push(...callsigns)
   for(let i=stack.length-1;i>0;i--){
    const k=Math.floor(rand()*(i+1)),v=stack[k]
    stack[k]=stack[i];stack[i]=v
   }
  }
  if(stack.at(-1).toLowerCase()===(previous??'').trim().toLowerCase()){
   if(stack.length===1)stack.push(callsigns[0]===stack[0]?callsigns[1]:callsigns[0])
   else stack.unshift(stack.pop())
  }
  return stack.pop()
 }
}
