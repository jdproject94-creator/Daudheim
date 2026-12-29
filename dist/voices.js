import {conversation,response} from './contacts.js'
import {conversationData} from './camp-talk.js'

export function gossip(p,c,topic=-1){
 const {where,lead,topics}=conversationData(p,c)
 const line=topics[topic]?.[1]||lead
 const choices=topics.map(([q],i)=>i===topic?'':response('data-topic="'+i+'"',q)).join('')
 return conversation(p,c,where,line,choices)
}
