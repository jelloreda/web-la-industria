import { useEffect, useState } from 'react'
import { Card, CardContent } from './ui/card'
import { BorderBeam } from './magicui/border-beam'
import { LOCATIONS, type Location } from '@/lib/brand'
import { api, type BarberoPublico } from '@/lib/booking-api'

function BarberCard({ nombre, foto, index }: { nombre: string; foto: string | null; index: number }) {
  const [fotoRota, setFotoRota] = useState(false)

  return (
    <Card
      className="group overflow-hidden"
      style={{
        animation: `fade-up 0.6s ease both`,
        animationDelay: `${index * 100}ms`,
      }}
    >
      {/* Foto de Yeasy; sin ella, la inicial */}
      <div className="h-40 sm:h-56 bg-carbon flex items-center justify-center relative overflow-hidden">
        {foto && !fotoRota
          ? <img src={foto} alt={nombre} loading="lazy" onError={() => setFotoRota(true)} className="w-full h-full object-cover grayscale contrast-105" />
          : <span aria-hidden className="font-coolvetica font-normal text-6xl text-gray-stone/30 select-none">{nombre[0]}</span>}
        <div className="absolute inset-0 bg-gradient-to-t from-dark2/60 to-transparent" />
      </div>

      <CardContent className="pt-5 pb-6">
        <p className="font-coolvetica font-normal text-base text-cream mb-1">{nombre}</p>
        <p className="font-work-sans text-[9px] uppercase tracking-[0.3em] text-arena">Barber</p>
      </CardContent>

      {/* BorderBeam on hover */}
      <BorderBeam className="opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
    </Card>
  )
}

/** El equipo sale de Yeasy; mientras carga, si falla o llega vacío, la lista de brand.ts. */
function SedeTeam({ sede }: { sede: Location }) {
  const [equipo, setEquipo] = useState<BarberoPublico[]>([])

  useEffect(() => {
    api.equipo(sede.id).then(r => setEquipo(r.equipo ?? []), () => {})
  }, [sede.id])

  const barberos = equipo.length
    ? equipo
    : sede.barbers.map(nombre => ({ id: nombre, nombre, foto: null }))

  return (
    <div>
      <h3 className="font-coolvetica font-normal text-xl uppercase text-cream mb-6">{sede.name}</h3>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {barberos.map((b, i) => <BarberCard key={b.id} nombre={b.nombre} foto={b.foto} index={i} />)}
      </div>
    </div>
  )
}

export function Team() {
  return (
    <section id="equipo" className="bg-dark2 py-24 px-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-3">
          <span className="block w-0.5 h-4 bg-gray-stone" />
          <span className="font-work-sans font-medium text-[9px] uppercase tracking-[0.45em] text-arena">
            El Equipo
          </span>
        </div>
        <h2 className="font-coolvetica font-normal text-3xl sm:text-4xl uppercase text-cream mb-14 tracking-tight">
          Tu barber
        </h2>

        <div className="flex flex-col gap-14">
          {LOCATIONS.map(l => <SedeTeam key={l.id} sede={l} />)}
        </div>
      </div>
    </section>
  )
}
