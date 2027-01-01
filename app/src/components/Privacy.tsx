import { useEffect, type ReactNode } from 'react'
import { LogoMark } from './LogoMark'
import { LAST_UPDATED, LEGAL_ENTITIES, PRIVACY_EMAIL, PRIVACY_PATH } from '@/lib/legal'
import { LOCATIONS } from '@/lib/brand'

const enlace = 'underline underline-offset-4 hover:text-cream'

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-coolvetica font-normal text-xl uppercase text-cream">{titulo}</h2>
      {children}
    </section>
  )
}

export function Privacy() {
  const { phone, whatsappUrl } = LOCATIONS[0]

  useEffect(() => {
    document.title = 'Política de privacidad · La Industria'
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', `https://www.laindustriabarber.com${PRIVACY_PATH}`)
  }, [])

  return (
    <div className="min-h-screen bg-carbon px-6 py-10">
      <div className="max-w-2xl mx-auto">
        <a href="/" className="inline-flex items-center gap-3 font-work-sans text-[10px] uppercase tracking-[0.3em] text-cream/75 hover:text-cream">
          <LogoMark showText={false} iconSize={32} />
          Volver a la web
        </a>

        <main className="mt-12 space-y-10 font-work-sans text-sm leading-relaxed text-cream/85">
          <header className="space-y-3">
            <h1 className="font-coolvetica font-normal text-3xl sm:text-4xl uppercase text-cream">Política de privacidad</h1>
            <p>Qué hacemos con tus datos cuando reservas cita en esta web. Última actualización: {LAST_UPDATED}.</p>
          </header>

          <Seccion titulo="Responsable">
            <p>El responsable de tus datos es la sociedad que explota la barbería en la que reservas:</p>
            <ul className="space-y-2">
              {LEGAL_ENTITIES.map(e => (
                <li key={e.location}>
                  <strong className="text-cream">{e.location}:</strong> {e.name}, NIF {e.taxId}, {e.address}.
                </li>
              ))}
            </ul>
            <p>Contacto para cualquier cuestión de privacidad: <a href={`mailto:${PRIVACY_EMAIL}`} className={enlace}>{PRIVACY_EMAIL}</a>.</p>
          </Seccion>

          <Seccion titulo="Qué datos tratamos">
            <p>
              Tu nombre y apellidos, tu número de teléfono y los datos de la cita (sede, servicio, día, hora y barber).
              Si ya has venido antes, unimos la reserva a tu ficha de cliente. Son necesarios para reservar: sin ellos
              no podemos darte la cita.
            </p>
          </Seccion>

          <Seccion titulo="Para qué y con qué base legal">
            <p>
              Para gestionar tu cita: apuntarla en la agenda, confirmártela (también por WhatsApp) y contactar contigo
              si hay algún cambio. La base legal es la ejecución de la reserva que nos pides (artículo 6.1.b del RGPD),
              por eso no te pedimos marcar ninguna casilla. No usamos tu teléfono para enviarte publicidad.
            </p>
          </Seccion>

          <Seccion titulo="Quién recibe tus datos">
            <p>No los vendemos ni los cedemos a terceros para sus propios fines comerciales. Para prestar el servicio intervienen:</p>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong className="text-cream">Yeasy:</strong> la agenda de reservas, donde se guarda tu ficha y tu cita, y que te envía su propia confirmación.</li>
              <li><strong className="text-cream">Vercel:</strong> el alojamiento de la web y del sistema que recibe la reserva.</li>
              <li><strong className="text-cream">Cloudflare:</strong> la conexión segura entre la web y nuestro sistema de avisos.</li>
              <li><strong className="text-cream">WhatsApp (Meta):</strong> el canal por el que te llega la confirmación.</li>
            </ul>
            <p>
              Algunos de estos proveedores pueden tratar datos fuera del Espacio Económico Europeo. En ese caso se
              aplican las garantías que exige el RGPD, como las decisiones de adecuación o las cláusulas contractuales
              tipo.
            </p>
          </Seccion>

          <Seccion titulo="Cuánto tiempo los guardamos">
            <ul className="list-disc pl-5 space-y-2">
              <li>Tu ficha y tu historial de citas, mientras seas cliente y hasta que pidas su supresión. Después, solo lo que la ley obligue a conservar, durante los plazos que marque.</li>
              <li>La copia de tu nombre y teléfono que usa nuestro sistema de avisos se borra en cuanto la confirmación se envía o deja de tener sentido.</li>
              <li>El historial de mensajes de nuestro sistema de envío por WhatsApp se borra a los 90 días.</li>
            </ul>
          </Seccion>

          <Seccion titulo="Tus derechos">
            <p>
              Puedes pedirnos acceder a tus datos, corregirlos, borrarlos, limitar su uso, oponerte a su tratamiento o
              recibirlos para llevarlos a otro sitio. Escríbenos a <a href={`mailto:${PRIVACY_EMAIL}`} className={enlace}>{PRIVACY_EMAIL}</a> o por WhatsApp al{' '}
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={enlace}>{phone}</a>, indicando
              qué quieres y el teléfono con el que reservaste. También puedes pedirnos ahí que no te enviemos más
              mensajes por WhatsApp.
            </p>
            <p>
              Si crees que no hemos atendido bien tu solicitud, puedes reclamar ante la{' '}
              <a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer" className={enlace}>Agencia Española de Protección de Datos</a>.
            </p>
          </Seccion>

          <Seccion titulo="Otros servicios de la web">
            <p>
              Medimos las visitas con Vercel Analytics, que no usa cookies. La sección de contacto incluye un mapa de
              Google Maps: al cargarlo, Google recibe datos de tu navegador y puede usar sus propias cookies según su
              política de privacidad.
            </p>
          </Seccion>
        </main>
      </div>
    </div>
  )
}
