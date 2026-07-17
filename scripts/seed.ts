import { faker } from '@faker-js/faker'
import { config } from 'dotenv'

config({ path: ['.env.local', '.env'] })

if (!(process.env.DATABASE_URL ?? 'file:./data/local.db').startsWith('file:')) {
  console.error('Refusing to seed a non-local database. DATABASE_URL must start with "file:".')
  process.exit(1)
}

const { db } = await import('../src/db/index.ts')
const {
  awardedBadges,
  badgeTypes,
  instructorFeedback,
  memories,
  projects,
  siteSettings,
  user,
  wallOfLoveMessages,
  TRACKS,
} = await import('../src/db/schema.ts')
const { uniqueSlug } = await import('../src/lib/slug.ts')

faker.seed(2026)

const pick = <T>(arr: readonly T[]) => arr[faker.number.int(arr.length - 1)]

/* ---------- name pools (Egyptian-flavored cohort) ---------- */

const firstNames = [
  'Mahmoud', 'Ahmed', 'Mohamed', 'Omar', 'Youssef', 'Khaled', 'Mostafa', 'Amr',
  'Karim', 'Tarek', 'Hassan', 'Hussein', 'Ali', 'Ibrahim', 'Abdelrahman', 'Ziad',
  'Sara', 'Nour', 'Salma', 'Mariam', 'Aya', 'Habiba', 'Farida', 'Yasmin',
  'Menna', 'Rana', 'Dina', 'Heba', 'Nada', 'Esraa', 'Hagar', 'Sondos',
  'Mai', 'Reem', 'Laila', 'Malak', 'Nadine', 'Jana', 'Hana', 'Shahd',
] as const

const lastNames = [
  'Ahmed', 'Hassan', 'Mahmoud', 'Ali', 'Ibrahim', 'Mohamed', 'Elsayed', 'Fahmy',
  'Farouk', 'Shalaby', 'Metwally', 'Abdelaziz', 'Elshamy', 'Ghanem', 'Sabry',
  'Ezz', 'Hamdy', 'Selim', 'Kamal', 'Fathy', 'Nassar', 'Sultan', 'Sherif',
  'Zaki', 'Ramadan', 'Saleh', 'Amin', 'Tolba', 'Khalil', 'Gaber',
] as const

/* ---------- content pools ---------- */

const bios = [
  'Nine months, a thousand cups of coffee, and one dream shipped.',
  'Came for the certificate, stayed for the people.',
  'Debugging by day, dreaming in SQL by night.',
  'From "hello world" to production — what a ride.',
  'I promised my mom this would be worth it. It was.',
  'The lab was my second home. Sometimes my first.',
  'Every bug taught me something. I learned a LOT.',
  'Proof that stubbornness compiles eventually.',
  'Building things that matter, one commit at a time.',
  'Grateful for every late night and every early demo.',
  'Turned curiosity into a career in nine months.',
  'The tassel was worth the hassle.',
]

const shoutouts = [
  'You made the hardest weeks feel easy. Thank you for everything!',
  'The lab was never boring with you around. Never change.',
  'Thanks for debugging my code at 2 AM. You are a legend.',
  'Your presentations set the bar way too high for the rest of us.',
  'From strangers to family in nine months. So proud of you!',
  'You explained things better than the docs ever could.',
  'I owe you at least a hundred coffees. Congratulations!',
  'Watching you grow this year was an honor. Go shine!',
  'Best teammate anyone could ask for. The industry is lucky.',
  'Your energy carried the whole track through crunch time.',
  'Thanks for sharing your notes, your snacks, and your patience.',
  'You turned every setback into a comeback. Inspiring!',
  'The graduation project would have sunk without you. Captain!',
  'Whoever hires you is winning the lottery. Congrats!',
  'Same team forever, even after graduation. Deal?',
]

const feedbackTemplates = [
  '{name} consistently delivered beyond expectations. Their capstone work showed real engineering maturity, and their willingness to help classmates made the whole track stronger.',
  'Watching {name} grow over these nine months has been remarkable. They arrived curious and left dangerous — in the best possible way. Any team would be lucky to have them.',
  '{name} has that rare combination of technical depth and genuine kindness. They asked the hard questions, did the hard work, and lifted everyone around them.',
  'From day one, {name} treated every assignment like a production system. Disciplined, thorough, and endlessly curious — a standout graduate of this intake.',
  '{name} turned every code review into a learning moment for the whole class. Sharp technically, humble personally. I could not be prouder.',
  'If I had to bet on one graduate to lead a team within three years, it would be {name}. Exceptional problem-solving and even better character.',
]

const memoryCaptions = [
  'First day orientation — nobody knew anybody yet.',
  'The whiteboard after our architecture "discussion". It got heated.',
  'Lab at midnight before the first milestone. Pure chaos, pure joy.',
  '3 AM pizza during graduation project crunch week.',
  'The day the demo finally worked. THE. DAY.',
  'Track vs track football match. We do not talk about the score.',
  'Celebrating the first deployed project with way too much cake.',
  'Study group that turned into a karaoke session somehow.',
  'When the AC broke during the summer sprint. We survived.',
  'Field trip day — the only photos where everyone looks rested.',
  'Our instructor pretending not to be proud. Failing.',
  'Last lecture. Nobody wanted to leave the room.',
  'The infamous merge conflict that took a whole afternoon.',
  'Presentation day fits. We clean up well!',
  'The corridor where all the real debugging happened.',
  'Iftar together during Ramadan — the best table in Egypt.',
]

const projectIdeas: Array<[string, string]> = [
  ['Tabibi', 'A telehealth platform connecting patients in rural Egypt with volunteer doctors, with offline-first appointment booking.'],
  ['Kashef', 'Fraud-detection dashboard for local e-commerce, flagging suspicious orders with an explainable scoring model.'],
  ['Ma3ak', 'A mental-health companion app with anonymous peer support circles and Arabic-first content.'],
  ['Sanad', 'Micro-donation platform matching NGOs with recurring donors, with full payment reconciliation.'],
  ['Warsha', 'Marketplace connecting local craftsmen with customers, including AR previews of custom furniture.'],
  ['Rehla', 'Trip-planning app for hidden gems across Egypt with community-curated itineraries.'],
  ['Zar3i', 'IoT dashboard for smallholder farmers tracking soil moisture and predicting irrigation windows.'],
  ['Ekra', 'A screen-reader-first reading platform for visually impaired Arabic speakers.'],
  ['Mawsem', 'Analytics suite for street vendors to track inventory and seasonal demand from a phone.'],
  ['Dars', 'Peer-tutoring scheduler matching university students by course, budget, and learning style.'],
  ['Naqla', 'Route optimizer for delivery co-ops in Cairo traffic, cutting fuel costs with live rerouting.'],
  ['Hekaya', 'Interactive storytelling app preserving Egyptian folk tales with narrated illustrations.'],
]

const badgeSeed: Array<[string, string, string]> = [
  ['Best Project', '🏆', 'Awarded for an outstanding graduation project.'],
  ['Most Helpful', '🤝', 'Always first to unblock a stuck classmate.'],
  ['Bug Slayer', '🐛', 'Hunted down the bugs nobody else could find.'],
  ['Night Owl', '🦉', 'Committed more code after midnight than before it.'],
  ['Presentation Pro', '🎤', 'Demos so smooth they should be illegal.'],
  ['Team Spirit', '⚡', 'The heartbeat of every group they joined.'],
  ['Fast Learner', '🚀', 'Picked up new stacks faster than npm installs them.'],
  ['Creative Mind', '🎨', 'Brought ideas nobody saw coming.'],
]

/* ---------- wipe (app tables only, FK-safe order) ---------- */

console.log('Wiping existing data…')
await db.delete(awardedBadges)
await db.delete(instructorFeedback)
await db.delete(wallOfLoveMessages)
await db.delete(memories)
await db.delete(projects)
await db.delete(badgeTypes)
await db.delete(siteSettings)
await db.delete(user)

/* ---------- site settings ---------- */

// Placeholder ceremony: Aug 30 2026, 18:00 Cairo (UTC+3 in DST) — admin-configurable later
await db.insert(siteSettings).values({
  id: 'singleton',
  graduationDate: new Date('2026-08-30T15:00:00Z'),
  intakeName: 'ITI Intake 45 — Class of 2026',
  welcomeMessage:
    'Nine months. Three tracks. One hundred and ten dreamers. The countdown to the cap toss has begun.',
})

/* ---------- users ---------- */

const takenSlugs = new Set<string>()
const takenEmails = new Set<string>()
const takenNames = new Set<string>()

function makeName(): string {
  for (let i = 0; i < 50; i++) {
    const name = `${pick(firstNames)} ${pick(lastNames)}`
    if (!takenNames.has(name)) {
      takenNames.add(name)
      return name
    }
  }
  return `${faker.person.firstName()} ${faker.person.lastName()}`
}

function makeEmail(name: string): string {
  const base = name.toLowerCase().replace(/[^a-z]+/g, '.')
  let email = `${base}@iti.test`
  let n = 2
  while (takenEmails.has(email)) email = `${base}${n++}@iti.test`
  takenEmails.add(email)
  return email
}

console.log('Creating users…')

const [admin] = await db
  .insert(user)
  .values({
    name: 'Site Admin',
    email: 'admin@iti.test',
    role: 'admin',
    emailVerified: true,
  })
  .returning()

const instructorNames = ['Dr. Wael Abbas', 'Eng. Mona Elkholy', 'Dr. Sherine Fouad']
const instructors = await db
  .insert(user)
  .values(
    TRACKS.map((track, i) => ({
      name: instructorNames[i],
      email: makeEmail(instructorNames[i]),
      role: 'instructor' as const,
      track,
      emailVerified: true,
      photoUrl: `https://i.pravatar.cc/300?img=${60 + i}`,
      bio: 'Proud to have guided this intake from first commit to final demo.',
    })),
  )
  .returning()

const STUDENT_COUNT = 110
const studentValues = Array.from({ length: STUDENT_COUNT }, (_, i) => {
  const name = makeName()
  const track = TRACKS[i % TRACKS.length]
  return {
    name,
    email: makeEmail(name),
    role: 'student' as const,
    track,
    slug: uniqueSlug(name, takenSlugs),
    bio: pick(bios),
    emailVerified: faker.datatype.boolean(0.7),
    photoUrl: `https://i.pravatar.cc/300?img=${(i % 70) + 1}`,
  }
})
const students = await db.insert(user).values(studentValues).returning()

/* ---------- badges ---------- */

console.log('Creating badges…')
const badges = await db
  .insert(badgeTypes)
  .values(badgeSeed.map(([name, icon, description]) => ({ name, icon, description })))
  .returning()

const awardedPairs = new Set<string>()
const awards: Array<typeof awardedBadges.$inferInsert> = []
while (awards.length < 60) {
  const badge = pick(badges)
  const student = pick(students)
  const key = `${badge.id}:${student.id}`
  if (awardedPairs.has(key)) continue
  awardedPairs.add(key)
  const awarder = faker.datatype.boolean(0.85)
    ? instructors.find((i) => i.track === student.track)!
    : admin
  awards.push({
    badgeTypeId: badge.id,
    studentId: student.id,
    awardedBy: awarder.id,
    awardedAt: faker.date.between({ from: '2026-04-01', to: '2026-07-10' }),
  })
}
await db.insert(awardedBadges).values(awards)

/* ---------- instructor feedback (~70% of students) ---------- */

console.log('Writing instructor feedback…')
const feedbackValues = students
  .filter(() => faker.datatype.boolean(0.7))
  .map((student) => ({
    instructorId: instructors.find((i) => i.track === student.track)!.id,
    studentId: student.id,
    message: pick(feedbackTemplates).replaceAll('{name}', student.name.split(' ')[0]),
    createdAt: faker.date.between({ from: '2026-06-01', to: '2026-07-15' }),
  }))
await db.insert(instructorFeedback).values(feedbackValues)

/* ---------- wall of love (~250 messages) ---------- */

console.log('Writing wall of love messages…')
const wallValues: Array<typeof wallOfLoveMessages.$inferInsert> = []
for (let i = 0; i < 250; i++) {
  const author = pick(students)
  let recipient = pick(students)
  while (recipient.id === author.id) recipient = pick(students)
  wallValues.push({
    authorId: author.id,
    recipientId: recipient.id,
    message: pick(shoutouts),
    isPublic: faker.datatype.boolean(0.7),
    createdAt: faker.date.between({ from: '2026-05-01', to: '2026-07-16' }),
  })
}
await db.insert(wallOfLoveMessages).values(wallValues)

/* ---------- memories (~40 photos) ---------- */

console.log('Uploading memories…')
const memoryValues = Array.from({ length: 40 }, (_, i) => ({
  uploadedBy: pick(students).id,
  imageUrl: `https://picsum.photos/seed/iti-memory-${i}/900/650`,
  caption: memoryCaptions[i % memoryCaptions.length],
  createdAt: faker.date.between({ from: '2025-11-01', to: '2026-07-16' }),
}))
await db.insert(memories).values(memoryValues)

/* ---------- projects (~80% of students) ---------- */

console.log('Adding capstone projects…')
const projectValues = students
  .filter(() => faker.datatype.boolean(0.8))
  .map((student) => {
    const [title, description] = pick(projectIdeas)
    return {
      studentId: student.id,
      title,
      description,
      link: faker.datatype.boolean(0.6)
        ? `https://github.com/${student.slug}/${title.toLowerCase()}`
        : null,
    }
  })
await db.insert(projects).values(projectValues)

/* ---------- summary ---------- */

console.log(`
Seed complete:
  1 admin        admin@iti.test
  ${instructors.length} instructors  ${instructors.map((i) => i.email).join(', ')}
  ${students.length} students   e.g. ${students[0].email} → /graduate/${students[0].slug}
  ${badges.length} badge types, ${awards.length} awards
  ${feedbackValues.length} feedback notes, ${wallValues.length} wall messages
  ${memoryValues.length} memories, ${projectValues.length} projects
`)
process.exit(0)
