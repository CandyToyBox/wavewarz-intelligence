import { audiusHandle, canonicalSongKey } from '@/lib/song-identity'

// Spotify pages for WaveWarZ artists and songs. Source: Candy's Spotify playlist "WaveWarZ: All the Artists, All the
// Music" (4tf3BgXRSBcNYWXjwwPCZ5), read 2027-01-02. A song is listed only when the artist and the full title match, so a
// remix never points at the original. Songs not listed use the artist's page; artists not listed show no Spotify logo.

/** Audius handle (lowercase) -> Spotify artist id. */
const ARTIST_BY_HANDLE: Record<string, string> = {
  '_0xquan': '1TEaEY2WcCdO6NKu4yOKo3',
  'aporkalypse78': '07efsGTavCNtGvq14GhcUs',
  'bennyj504': '1FIMw1GVuUk7MmkmLRzxJG',
  'bennyj504wavewarz': '1FIMw1GVuUk7MmkmLRzxJG',
  'cannonjones973': '7KDPpUvdduamG9AmrNTZDI',
  'checklife_': '4BAQdnYG3w7CnvoJV58bR3',
  'dcoopofficial': '4Yy2AYCxNHcRMgRsNJPBY9',
  'dopestilo': '5rwfck98ISvIj1vCez6oiY',
  'frameworkfortune': '5BZU4ozcC3AwiXKaWfsIVZ',
  'gesd1': '5OoaJpyCiF9qgKNf7woCeN',
  'godcloud': '103fgwQKxcqPHioxsgUDeX',
  'hurric4n3ike': '5x3pUgROCueytLsG0Xy35H',
  'imanafrikah': '5uo05oOGYpGvTmKPUbE7YI',
  'inkspiremusic': '10ya7C75qoDIaeT7ch6SAB',
  'itsmoneymiller': '36INIFRQz15pfKzM0E8rIv',
  'kata7yst': '1lpmFtLckoiPVEFX9SJX5j',
  'luiwrites': '5hjw4eCfw4mlB7xmCChRnf',
  'nessytherilla': '7hqCuQulEdCMUye8L2TYX4',
  'nftwonderfull': '3WC1xsr8oOL4v4uTF9Y8s3',
  'pkmncto': '0UwU3N45ftxe3J9zR91XCK',
  'rocky2grimey': '52KooaxTRBbp193fRn1nDH',
  'shawnsporter': '6nzSEhBdoJayopcOfuKyLl',
  'srchappell': '61SikWhLvrkV6gcGv35PHa',
  'stilothelabel': '5rwfck98ISvIj1vCez6oiY',
  'xtinct_official': '4zmsthsDaKcKPRODNngAgt',
  'yoshiromare': '3O3sCMFuOfO7y0dykz7TFN',
}

/** artist_profiles.artist_id -> Spotify artist id, for artists with no Audius handle on their profile. */
const ARTIST_BY_PROFILE: Record<string, string> = {
  '4a7bd462-69d8-41f0-a421-deefa23c6a95': '2cFQUSdsDfUSxXLJjF6z2y', // AI LUI
  'b28a5aa8-e52e-40f7-b36c-56fd952f7321': '6Iz4XoNjK2jKKRAnXTlY7E', // AYOTEMI
  '2db7479b-9e23-47ca-b164-398787a897b9': '6D4ju6tPWpyAVcoz1LExFU', // Atchblockbaby
  'f36f3981-9d09-4804-8515-b9f13d8d996e': '6LKOBYuCj6G0QRVnvYv5PZ', // BallOutCut
  '36ce1b28-1e68-4185-9dc4-be3d98b834f9': '1FIMw1GVuUk7MmkmLRzxJG', // Benny J
  '00692155-c57a-430b-885b-f02bc6915ed2': '3zIEn6ebv9TgeonB2dd8it', // Davyd
  '54817d70-196d-43ca-8159-d33bcee24ea1': '49CDcZRAZ947GYPYnhxJGW', // Dr. Bruce
  'fb001e36-d787-4e4d-88c9-246a1448a28a': '5OoaJpyCiF9qgKNf7woCeN', // GESD1
  '3aa2494d-2df9-4315-b419-0c46ff680c10': '3WC1xsr8oOL4v4uTF9Y8s3', // ItzWonderfull
  '38cdc8bf-e051-45c6-b5c0-5a16b1615a5b': '5kUeVLOtLxWbz88hKQX5kE', // JayStreetz
  '587004ad-eb61-42d2-a2e9-9c658061fb52': '1Pt2likNBEJX171Q974e7F', // JED XO
  'cbcd153e-631c-410e-8708-ed98256e2889': '4DDXri2R08Sc3H2dn016XV', // K1DDV3NOM
  '2c4b3b11-7b76-4003-8cdf-ad7f624d6759': '0GqDJx4mvQR1OA6IFT5Opo', // LexiBanti
  '8c24b48e-87df-4061-b7e8-f983070202aa': '2Xtbpdp1ykNQVO3G8oZdM6', // MOZAY
  '6c68ff6b-1f84-455a-8b05-52f4e0ccae86': '1XaXS9uweOAEjNwkaStmI8', // Preshzino Songz
  'ffda9db2-9138-4f73-a4f4-57d409838f96': '4jFwn7Ik5kLSMWmGVz553h', // PROF!T
  '6548049c-42c3-4fd0-9f00-f3ca0c8f6b04': '1jfEczZcdGv8cAWYMEZzXe', // Wiz (DaWizardBeatz)
}

/** Audius song path (lowercase) -> Spotify track id. */
const TRACK_BY_SONG: Record<string, string> = {
  '_0xquan/no-fud-explicit': '2QJhCB8JKK3Qvulj7bWYSx',
  'aporkalypse78/808s-empty-spaces-1': '5McUxfk62nrOaexuy3B1VW',
  'aporkalypse78/before-the-applause': '4DxcuV3bJRmy22KT2uszdM',
  'aporkalypse78/ghost-town-table-for-one': '30rQrMrFu62SsqnDtmvygi',
  'aporkalypse78/head-case': '1SDe8H0X9oqa0gulGq3GeB',
  'aporkalypse78/mudbugs-and-moonshine': '3PgZUaitD3oby92VcWfkVb',
  'aporkalypse78/my-humid-hell': '2ZdzDAAKRaCRezaG9mmyyX',
  'aporkalypse78/prettiest-monsters': '4VEUHd5NBWiJ1clC9pWScr',
  'aporkalypse78/rain-out': '5GdHE8VpjxkicYEwVae4QA',
  'aporkalypse78/roll-it': '1cIXmu8Bm0NUqrIt1UR8ss',
  'aporkalypse78/shards-of-the-kingdom': '4EsyMkGl8zWynfDINFxpzF',
  'aporkalypse78/the-brick': '4ORc7hADm7AL4tQYCGnd7v',
  'aporkalypse78/vacant-eyes': '6dg16YbNNjCEv95zDTMZ5a',
  'aporkalypse78/why-yall-hating': '5h8VcninUjQpMN014rovaj',
  'bennyj504/astral-odyssey': '4DGEA3oyoKToLQvIWuaVaJ',
  'bennyj504/dont-try-it': '6mkX2p8uiaVTKxPBwNYTls',
  'bennyj504/faafo': '2eIUS7BAUscE4cXCF7KjBk',
  'bennyj504/tickticktick': '0q2a6IJEwiwBB950WAiy4c',
  'bennyj504wavewarz/high-that-i-crave': '3aUDBspn8sgkG62F8jKIm2',
  'bennyj504wavewarz/no-composure': '0rKcVry4lDcDGa35HPPCp4',
  'checklife_/cheers': '2TZUOrKUc29Pzb2rCVSCOz',
  'checklife_/last-year-ft-where4artthouromeo': '4B7XtN5zYWG4L6G22AsRme',
  'dcoopofficial/supernova-light': '3FjDguhxIPH12AYMt1k6SV',
  'dopestilo/bonita-2': '5hIAIKfgK0VUQYuB89E6cn',
  'dopestilo/bonita-201': '5hIAIKfgK0VUQYuB89E6cn',
  'dopestilo/feel-this-way': '1nh1Qab8eVuhqfcPWP554G',
  'dopestilo/hero': '32cjj7f3omhYA1wUguWMJp',
  'dopestilo/mamacita': '6zPGKiRvxw9vPl5fKgHrcW',
  'dopestilo/nothing-to-lose-1': '5EUehlgD0jSeQQ3vwpQkuc',
  'dopestilo/paradise': '0dcvN3hv0XrHVftkff0170',
  'dopestilo/save-me': '4ZUzSAxLjSaszmE6a9vnO0',
  'dopestilo/stay': '4x8u9BsU0EPhYdezFf5llA',
  'dopestilo/together': '3Hen7fTyVmo9IBRmxFCPbt',
  'dopestilo/young-buck': '0soeg7fgRly3uREUxefXL3',
  'frameworkfortune/2-out-there': '5jrdcs16lxGGcZAwyQdQ9k',
  'frameworkfortune/baked-potato': '5KG40BNiIHUTsxPZSSlTte',
  'frameworkfortune/bob-intro': '35IqBFskkwiXfhCVcq4MLn',
  'frameworkfortune/data': '0kFlXEygSLXSKxnlJLTfnl',
  'frameworkfortune/enter-the-void-intro-4': '3E2u1UB1Etd9JEB9ps3QkG',
  'frameworkfortune/enterlude': '4l3Gb6nb5kXxoio8QCALrD',
  'frameworkfortune/fish-fry': '5VNzpN9mxKUrrlTmiJHs5F',
  'frameworkfortune/glorilla-glue': '5JqnfX9LKt9GHuTHSwx59A',
  'frameworkfortune/gods-o-wars': '1ixOAhyPZXNeLHyvNdHw89',
  'frameworkfortune/hard-mode-only': '4dDNYxiKFP950yGmTDjhyE',
  'frameworkfortune/high-noon': '4i243i5K7L93UtKSSxjTLg',
  'frameworkfortune/lets-play': '2Coi2FS8ovMofk3qA9TFLE',
  'frameworkfortune/lets-play-1': '2Coi2FS8ovMofk3qA9TFLE',
  'frameworkfortune/pixelated': '41GjgKnA1ZmuZ6pmy8e8ON',
  'frameworkfortune/sativa-in-the-wounds': '1Z1lhJYDiUjFOwAcleufzD',
  'frameworkfortune/scaredless': '4rL5bZyxl4kEZhwfcHHilk',
  'frameworkfortune/still-degen-2': '5Kytdw6SLLQ82zMWp7WU9v',
  'frameworkfortune/suits-and-ties': '4pEdypAdXQsY7JjLEfPvtm',
  'frameworkfortune/the-upside-down': '4AksqR6SO2PbpmcqdLFIyJ',
  'gesd1/jugbadi-bounce-ft-jaystreetz': '7z5AdMLCeG9VYeMO7pOUxb',
  'godcloud/new-sick': '0oBoqimT0cRvv0RWXH7AjK',
  'godcloud/perfect-cell': '39jBcNik4vl4kAQdxEuVFt',
  'godcloud/sun': '2Iw6D9G9zuue1X9XVFVIqE',
  'hurric4n3ike/manwavez-feat-stilo-world': '7BF77gr5vncwacTnhizB4z',
  'imanafrikah/farcaster-song': '4gHFWsI1YGlnj3SOXv0QJY',
  'inkspiremusic/highspeed': '2zl6BvZeymrcekLkD1tACa',
  'itsmoneymiller/feel-the-action': '4tkP6yrA7mFWLLZnqtULW2',
  'kata7yst/double-back': '5hrq7MAKlIi5gFBrv75dGJ',
  'kata7yst/double_back': '5hrq7MAKlIi5gFBrv75dGJ',
  'kata7yst/kata-flow': '5ml3uROSc7vGUZcBnXCFqx',
  'kata7yst/kryptonite': '1AjuKgDJGizMLQ9COQFBKV',
  'kata7yst/kryptonite-1': '1AjuKgDJGizMLQ9COQFBKV',
  'kata7yst/kryptonite-2': '1AjuKgDJGizMLQ9COQFBKV',
  'kata7yst/pimp-freestyle': '22gq3kVUXdlPqtbOOljKBr',
  'luiwrites/animal-freestyle': '7lxk5VfYQYxWYGE8SlyCOU',
  'luiwrites/bleu-dream': '22tXk86rjLyfwYH2fzEfa7',
  'luiwrites/caino': '02NCLhLhdsMA3QQFVJYniY',
  'luiwrites/dale-vuelta-360': '2ovreARZVsafvYUpVPOhRW',
  'luiwrites/holy-ft-mikey-rivers': '4Eo3lBGKMlPOCNVKKEopcf',
  'luiwrites/its-a-mood': '6JznunPA0S4HwP4fHanNql',
  'luiwrites/livin': '3HAs3bvNlmHX2TPkHZ1Yzs',
  'luiwrites/love-languages': '12BqJ82G0nsyZ6tphUa74w',
  'luiwrites/loveunderstandinspire': '3KQA4QXTNjgZifRuYhkjRf',
  'luiwrites/maki': '0SCxL0yTF4WCaTEmOL2QUt',
  'luiwrites/mulata': '5e81g792X6DRIfnEHlsvA5',
  'luiwrites/no-sleep-gang': '00AbFEFpNacu7MczhyNrdq',
  'luiwrites/revibed': '45D6Za1lV7aiUQZWru29zb',
  'luiwrites/rich-made': '0CALAqI5MZ5YLeZfl4CzAw',
  'luiwrites/sagin': '6E02rEuuPBNMKJFQXdj27V',
  'luiwrites/this-aint-for-the-basics': '3jF0rBllv3wwYx5dSfHrM7',
  'luiwrites/this-aint-for-the-basics-1': '3jF0rBllv3wwYx5dSfHrM7',
  'luiwrites/twice-demo': '65WC0Wmvzjf3j8AynMilGg',
  'nessytherilla/4-the-hearts': '1pznEKfMiIf1MGntYrxR4u',
  'nessytherilla/wagbg': '2paBlMkBERNSxO5YmzLXwW',
  'nftwonderfull/gary-v-ft-johnny-dunn-p-arcothisgocrazy': '7EHWaaWtVO0Xmali5Orbup',
  'pkmncto/someone-will': '6E6WD4Wex4ETVw1U2ekFfb',
  'pkmncto/tomorrow-can-wait': '7iE31jprVEKetXCwR2PukQ',
  'rocky2grimey/dont-talk-to-me': '4HSfv2X3rxcTobFtVw3MH4',
  'rocky2grimey/freak-ft-jamillions': '1iPCr8mEmETI3aIjHAK8Wg',
  'rocky2grimey/i-still-rap-freestyle': '6oA91CYjgRPxX7bRCzJchE',
  'rocky2grimey/introbreak-em-down': '2CUvn9xKwENMVLfpc7SKtA',
  'rocky2grimey/lonely': '4JBl7a81zMQvhv6ucdFaoX',
  'shawnsporter/rid-this-rock-of-disasters': '3GEo93vbc6KBSKADAwN350',
  'srchappell/algorithm': '5dCVPrBiMXproYSrxDhx1U',
  'srchappell/another-weekend-wasted': '2NTLtPYNerJzFjn5INlUsa',
  'srchappell/blowing-kisses-in-the-wind': '3Fa5f38FrmPHIUyexilz8x',
  'srchappell/burn-baby-burn': '4HfsjsUVapasEDC1Zw8KOo',
  'srchappell/children-of-the-night': '3Jzd0oYehGTS8pOIfr8IgZ',
  'srchappell/cowboys-and-horses': '46mR4Vw1SigRUehJhkjRWX',
  'srchappell/dont-forget-to-live': '3gSawpp6kavMfi5J3o5qt9',
  'srchappell/dream-til-you-die': '0WmxqYSHupYV1Sjwr4YOW0',
  'srchappell/higher-than-ever': '6GpHPwpGnfI2I1x6LsAsqa',
  'srchappell/im-a-giant': '4TyeuTRlWEHLuwex5WuAcZ',
  'srchappell/im-a-giant-by-srchappell': '4TyeuTRlWEHLuwex5WuAcZ',
  'srchappell/john-hughes': '4rxxSHDZ7wEP5Do1RpmRos',
  'srchappell/just-dont': '5FdkNReAUsgonVzwCTzLXu',
  'srchappell/late-july': '3Te0sHPdMFeSU50Y7lS4SD',
  'srchappell/lifes-too-hard-today': '2t4RGcA175Uq1xxk26HecM',
  'srchappell/lighthouse': '1pVdUJfjZ2gLq3PohfHTTN',
  'srchappell/little-miss-promiscuous': '24iLu4aDnwlQq1XedCMtk2',
  'srchappell/miami-buzz': '2j7DqMBZ9WS1mgC4Ntqadq',
  'srchappell/poets-kiss': '7l7ZTMzT1yQALVXvTevcYH',
  'srchappell/ride-ride': '1ReUYsZoIPPwnIYntckPwK',
  'srchappell/round-and-around': '3iJVpNvwzpVRhx3GKEGSHX',
  'srchappell/rude-girl': '2SDGy27qxKDEm9VUuOcgQq',
  'srchappell/say-it-with-your-chest': '2XnJ8fCZK5RBfZmxLXrpZz',
  'srchappell/she-smells-like-rock-n-roll': '69ig0Z3uKxKPhdOsfYLyCP',
  'srchappell/signals': '6Svo4LsTTtRu47UqIksfwA',
  'srchappell/sing': '5dYKP5Yn4hX7NeI3pPmV4d',
  'srchappell/subway-riders': '2oBnx9RhiY1bsu3HGZtvXi',
  'srchappell/sunflowers-over-skulls': '0LT6UEV1uVKMMoUvRT6e0D',
  'srchappell/super-star': '5TnIDQkD7dc4FiP8dNisgU',
  'srchappell/the-in-between-1': '751MBnseeVGzUwuCngYvLR',
  'srchappell/tomorrow-starts-tonight': '54eEVialeDrFdvzTGz5EOO',
  'srchappell/toxic-love': '0ZmazJoGqAlnSkZVpzO9cN',
  'xtinct_official/ahogando': '5dImOXwVsC0p8thcnwQpoL',
  'xtinct_official/goku': '5URZYWjivicVhrUU1BhSeb',
  'xtinct_official/the-serpent': '7xjjl2nXE50qLH5GaPMXUT',
  'xtinct_official/xtinct-ahogando_master': '5dImOXwVsC0p8thcnwQpoL',
  'yoshiromare/azul-verde-plasma': '1J7xFTOeP8vqwN1qydEs2N',
}

const artistUrl = (id: string) => `https://open.spotify.com/artist/${id}`

export function spotifyForArtist(handle: string | null | undefined, profileId?: string | null): string | null {
  const id = (profileId && ARTIST_BY_PROFILE[profileId]) || (handle && ARTIST_BY_HANDLE[handle.toLowerCase()])
  return id ? artistUrl(id) : null
}

/** The song on Spotify, or the artist's page when that song is not matched. */
export function spotifyForSong(musicLink: string | null | undefined): { url: string; exact: boolean } | null {
  const track = TRACK_BY_SONG[canonicalSongKey(musicLink, null).replace(/^audius:/, '')]
  if (track) return { url: `https://open.spotify.com/track/${track}`, exact: true }
  const artist = spotifyForArtist(audiusHandle(musicLink))
  return artist ? { url: artist, exact: false } : null
}
