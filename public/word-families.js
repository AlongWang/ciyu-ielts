// Related word forms from the existing IELTS list. Dictionary IDs stay stable.
const wordFamilies = `
account accountant
accredit discredit incredible accreditation
acquaint acquaintance
adapt adaptation
addition additional
admit admission
advantage advantageous
adventure adventurous
afflict afflicting
alter alternate alternative
analyse analysis
anticipate anticipation
antique antiquity
apparent apparently
appear appearance
apply appliance
approve approval
approximate approximately
arrange arrangement
ascribe describe inscribe prescribe subscribe transcribe transcript circumscribe subscription transcription
aspire aspiration
assimilate assimilation
assist assistant assistance assistantship
associate association
assure assurance
attain attainable
attend attendance
attract detract extract abstract contract distract attraction attractive abstraction distraction
avail availability
bare barely
benefit beneficial benevolent
bounce bouncing
brief briefly
captive captivity
cognition recognize recognition
collect collection
combine combination
commit commitment
compare comparable
compensate compensation
compete competition
complicate complicated
compose composition
compress pressure suppress suppression decompression
concentrate concentration
concept deceive conceive perceive receiver deception reception conception conceptual perception receptionist misconception
condition conditioner
conduct conductive
confuse confusion
connect connection
consequent consequently
conserve conservation conservative
consist consistent
constitute constitution
consult consultant
continent continental
contrive contrived
controversy controversial
convention conventional
converse conversely conversation
correspond correspondence
counsel counsellor
create creation creative recreate recreation recreational
critic critical criticise
crush crushing
cultivate cultivation
define definite definition
dense density
depend independent independence
deplete depletion
desire desirable
deteriorate deterioration
devastate devastating
develop redevelopment
digest digestive
dimension dimensional
dispense dispenser
disrupt bankrupt eruption interrupt
distort distortion
distribute distribution
disturb disturbance
diverse diversify diversity
biological biodiversity microbiology antibiotic amphibious
dizzy dizziness
dominate domination
donate donation
dwell dweller
economic economical
effect effective
eject ejection
emit emission
employ unemployment
entertain entertainment
equip equipment
evaluate evaluation
excavate excavation
excess excessive
execute execution
exhaust exhaustion exhaustive exhaustible
exist existence
exploit exploitation exploitative
explore explorer
transport transportation portable export
extend extendable
external externally
extinct extinction
extinguish extinguisher
fair fairly
fate fatal
fertile fertilise
flexible flexibility
fluctuate fluctuation
foresee foreseeable
form formal conform uniform formality transform conformity
formulate formulation
frustrate frustrating frustration
fulfil fulfillment
fuse fusion
general generalise
graduate postgraduate undergraduate
graph graphic telegraph demographic photography bibliography lexicographer cinematography
heal healing
holistic holistically
identify identifiable
ignore ignorant ignorance
illustrate illustration
imagine imagination imaginative
impoverish impoverished
impression impressive
improve improvement
infer inference
inflate inflation
inspire inspiring
install installment
institute institution
structure construct construction instruct obstruct destruction destructive infrastructure
instrument instrumental
intense intensify intensity intensive
intent intention
intern internist internship
interpret interpretation
invade invader
irritate irritation
journal journalist
lateral laterality
legislation legislative
locate location
luxury luxuriant
manipulate manipulative
manufacture manufacturer
margin marginally
mass massive
mere merely
metaphor metaphorical
migrant migrate migratory immigration
moderate moderation
moral morality
motivate motivational motive
nutrition nutritional
object objectify
occasion occasional
option optional
organ organic organism organize
ornament ornamental
overlap overlapping
participate participation
particular particularly
perform performance
poison poisonous
populate population
possess possession
precise precision
predict predictable prediction contradict contradiction dictation
prepare preparation
prior priority
process processor
productive productivity counterproductive
profession professional
prohibit prohibitive
promise promising
promote promotion
propel propellant
propose proposal
prosper prosperous
refer reference
refresh refresher refreshment
refund refundable
region regional
reinforce reinforcement
relate relation relative correlation interrelationship
rely reliable
remark remarkable
remove removal
renew renewal renewable
represent representative
require requirement
requisite requisition
reserve reserved reservation
resist resistant resistance
restrict restriction
retail retailer retailing
revive revival
saline salinity
scholar scholarship
secure security
solve resolve solution
sophisticate sophisticated
specific specification
stain stainless
statistic statistically
subject subjective
substitute substitution
sustain sustainable
technical technique technician
temporary contemporary
transit transition
trivial trivialize
urban urbanization
variety various variation variability
vision visual visible invisible
supervise supervisor
vital vitality
`.trim().split('\n').map(family => family.split(' '))

const wordOrder = (() => {
  const ids = new Map(words.map(([word], id) => [word, id]))
  const familyById = new Map()
  for (const spellings of wordFamilies) {
    const family = spellings.map(word => ids.get(word)).filter(id => id !== undefined)
    for (const id of family) familyById.set(id, family)
  }
  const ordered = new Set()
  words.forEach((_, id) => {
    for (const member of familyById.get(id) || [id]) ordered.add(member)
  })
  return [...ordered]
})()
