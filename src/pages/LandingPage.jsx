import { useNavigate } from 'react-router-dom'
import {
  ArrowRight, Wallet, TrendingUp, PieChart, Shield,
  Zap, BarChart3, Target, CreditCard, ChevronRight,
  ArrowUpRight, Command, Smartphone
} from 'lucide-react'

const features = [
  {
    icon: Wallet,
    title: 'Multi-cuenta',
    desc: 'Bancos, efectivo, tarjetas y billeteras digitales en un solo lugar.',
    color: '#10B981',
  },
  {
    icon: BarChart3,
    title: 'Presupuestos',
    desc: 'Planifica y compara tu ejecución mensual contra lo presupuestado.',
    color: '#3B82F6',
  },
  {
    icon: TrendingUp,
    title: 'Inversiones',
    desc: 'CDTs, fondos, acciones y crypto. Rastrea rendimientos en tiempo real.',
    color: '#8B5CF6',
  },
  {
    icon: Target,
    title: 'Metas de ahorro',
    desc: 'Define objetivos financieros y visualiza tu progreso.',
    color: '#F59E0B',
  },
  {
    icon: CreditCard,
    title: 'Deudas inteligentes',
    desc: 'Tablas de amortización automáticas y estrategias de pago.',
    color: '#EF4444',
  },
  {
    icon: PieChart,
    title: 'Análisis profundo',
    desc: 'Categorías, tendencias y gráficos para entender tu dinero.',
    color: '#06B6D4',
  },
]

export default function LandingPage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen" style={{ background: '#020617' }}>

      {/* ── Navbar ── */}
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50,
        background: 'rgba(2, 6, 23, 0.85)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(148, 163, 184, 0.08)',
      }}>
        <div style={{
          maxWidth: 1100, margin: '0 auto', padding: '0 24px',
          height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8,
              background: 'linear-gradient(135deg, #34D399, #059669)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{ color: '#fff', fontWeight: 700, fontSize: 14, fontFamily: 'Space Grotesk' }}>P</span>
            </div>
            <span style={{ fontFamily: 'Space Grotesk', fontWeight: 600, fontSize: 16, color: '#F1F5F9', letterSpacing: '-0.02em' }}>
              Platify
            </span>
          </div>
          <button
            onClick={() => navigate('/app')}
            style={{
              background: '#10B981', color: '#fff', border: 'none',
              padding: '8px 20px', borderRadius: 8, fontWeight: 600, fontSize: 14,
              fontFamily: 'Space Grotesk', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            Abrir App <ArrowRight size={14} />
          </button>
        </div>
      </nav>

      {/* ── Hero Section ── */}
      <section style={{ paddingTop: 140, paddingBottom: 80, textAlign: 'center', position: 'relative' }}>
        {/* Glow effect */}
        <div style={{
          position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)',
          width: 700, height: 500, borderRadius: '50%',
          background: 'radial-gradient(ellipse, rgba(16,185,129,0.08) 0%, rgba(99,102,241,0.04) 50%, transparent 80%)',
          pointerEvents: 'none',
        }} />

        <div style={{ position: 'relative', maxWidth: 700, margin: '0 auto', padding: '0 24px' }}>
          {/* Badge */}
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '6px 16px', borderRadius: 100,
            border: '1px solid rgba(148, 163, 184, 0.12)',
            background: 'rgba(11, 17, 32, 0.8)', marginBottom: 32,
          }}>
            <Zap size={13} color="#F59E0B" />
            <span style={{ fontSize: 12, fontWeight: 500, color: '#94A3B8' }}>
              Finanzas personales para colombianos
            </span>
          </div>

          <h1 style={{
            fontFamily: 'Space Grotesk', fontSize: 'clamp(40px, 6vw, 72px)',
            fontWeight: 700, lineHeight: 1.08, letterSpacing: '-0.03em',
            color: '#F1F5F9', marginBottom: 24,
          }}>
            Tu dinero,{' '}
            <span style={{
              background: 'linear-gradient(135deg, #10B981, #6366F1)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>
              bajo control
            </span>
          </h1>

          <p style={{
            fontSize: 18, lineHeight: 1.7, color: '#94A3B8',
            maxWidth: 520, margin: '0 auto 40px',
          }}>
            Registra gastos, planifica presupuestos, gestiona deudas e inversiones.
            Todo diseñado para pesos colombianos.
          </p>

          {/* CTA Buttons */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button
              onClick={() => navigate('/app')}
              className="animate-pulse-glow"
              style={{
                background: '#10B981', color: '#fff', border: 'none',
                padding: '14px 32px', borderRadius: 12, fontWeight: 600, fontSize: 16,
                fontFamily: 'Space Grotesk', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 8,
              }}
            >
              Comenzar gratis <ArrowRight size={18} />
            </button>
            <a
              href="#features"
              style={{
                background: 'transparent', color: '#F1F5F9',
                border: '1px solid rgba(148, 163, 184, 0.2)',
                padding: '14px 32px', borderRadius: 12, fontWeight: 500, fontSize: 16,
                fontFamily: 'Space Grotesk', cursor: 'pointer', textDecoration: 'none',
                display: 'flex', alignItems: 'center', gap: 8,
              }}
            >
              Ver funcionalidades <ChevronRight size={16} />
            </a>
          </div>
        </div>
      </section>

      {/* ── Stats Bar ── */}
      <section style={{ maxWidth: 800, margin: '0 auto', padding: '0 24px 64px' }}>
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16,
        }}>
          {[
            { value: '100%', label: 'Gratis' },
            { value: 'COP', label: 'Pesos colombianos' },
            { value: '∞', label: 'Transacciones' },
            { value: 'PWA', label: 'Instálala' },
          ].map((stat, i) => (
            <div key={i} style={{
              textAlign: 'center', padding: '20px 12px', borderRadius: 16,
              background: 'rgba(11, 17, 32, 0.6)', backdropFilter: 'blur(12px)',
              border: '1px solid rgba(148, 163, 184, 0.08)',
            }}>
              <p style={{
                fontFamily: 'Space Grotesk', fontSize: 24, fontWeight: 700,
                background: 'linear-gradient(135deg, #10B981, #6366F1)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              }}>{stat.value}</p>
              <p style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Dashboard Preview ── */}
      <section style={{ maxWidth: 900, margin: '0 auto', padding: '0 24px 80px' }}>
        <div style={{
          borderRadius: 20, overflow: 'hidden',
          border: '1px solid rgba(148, 163, 184, 0.12)',
          background: '#0B1120', padding: 32,
        }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
            <div>
              <p style={{ fontSize: 11, color: '#64748B', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Balance total</p>
              <p style={{ fontFamily: 'Space Grotesk', fontSize: 32, fontWeight: 700, color: '#F1F5F9', marginTop: 4 }}>$4.250.000</p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <span style={{
                padding: '6px 12px', borderRadius: 8,
                background: 'rgba(16,185,129,0.1)', color: '#10B981',
                fontSize: 12, fontFamily: 'JetBrains Mono', fontWeight: 600,
              }}>+$3.200.000</span>
              <span style={{
                padding: '6px 12px', borderRadius: 8,
                background: 'rgba(239,68,68,0.1)', color: '#EF4444',
                fontSize: 12, fontFamily: 'JetBrains Mono', fontWeight: 600,
              }}>-$1.850.000</span>
            </div>
          </div>

          {/* Chart bars */}
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 120 }}>
            {[40, 65, 45, 80, 55, 70, 90, 60, 75, 50, 85, 95].map((h, i) => (
              <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2, justifyContent: 'flex-end', height: '100%' }}>
                <div style={{
                  borderRadius: '3px 3px 0 0',
                  background: `linear-gradient(to top, rgba(16,185,129,0.5), rgba(16,185,129,0.2))`,
                  height: `${h}%`,
                }} />
                <div style={{
                  borderRadius: '0 0 3px 3px',
                  background: `linear-gradient(to bottom, rgba(239,68,68,0.3), rgba(239,68,68,0.1))`,
                  height: `${Math.max(8, h * 0.35)}%`,
                }} />
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
            {['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'].map(m => (
              <span key={m} style={{ fontSize: 10, color: '#475569', flex: 1, textAlign: 'center' }}>{m}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features Grid ── */}
      <section id="features" style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px 80px' }}>
        <div style={{ textAlign: 'center', marginBottom: 48 }}>
          <p style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#10B981', fontWeight: 600, marginBottom: 12 }}>
            Funcionalidades
          </p>
          <h2 style={{ fontFamily: 'Space Grotesk', fontSize: 36, fontWeight: 700, color: '#F1F5F9', marginBottom: 12 }}>
            Todo lo que necesitas
          </h2>
          <p style={{ fontSize: 15, color: '#94A3B8', maxWidth: 480, margin: '0 auto' }}>
            Herramientas poderosas diseñadas para el manejo financiero real de los colombianos.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
          {features.map((f, i) => {
            const Icon = f.icon
            return (
              <div key={i} style={{
                padding: 24, borderRadius: 16,
                background: '#111927',
                border: '1px solid rgba(148, 163, 184, 0.08)',
                transition: 'border-color 0.2s',
              }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 12, marginBottom: 16,
                  background: `${f.color}15`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon size={20} color={f.color} strokeWidth={1.8} />
                </div>
                <h3 style={{ fontFamily: 'Space Grotesk', fontWeight: 600, fontSize: 16, color: '#F1F5F9', marginBottom: 6 }}>
                  {f.title}
                </h3>
                <p style={{ fontSize: 14, color: '#64748B', lineHeight: 1.6 }}>
                  {f.desc}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      {/* ── How it works ── */}
      <section style={{
        padding: '80px 24px',
        background: 'rgba(11, 17, 32, 0.5)',
      }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <p style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.15em', color: '#10B981', fontWeight: 600, marginBottom: 12 }}>
              Cómo funciona
            </p>
            <h2 style={{ fontFamily: 'Space Grotesk', fontSize: 36, fontWeight: 700, color: '#F1F5F9' }}>
              Tres pasos para el control total
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 32 }}>
            {[
              { step: '01', title: 'Registra', desc: 'Añade tus cuentas, ingresos y gastos fijos. Configura categorías a tu medida.' },
              { step: '02', title: 'Planifica', desc: 'Crea presupuestos mensuales, define metas de ahorro y estrategias de pago de deudas.' },
              { step: '03', title: 'Analiza', desc: 'Visualiza tendencias, compara presupuesto vs ejecución y toma mejores decisiones.' },
            ].map((item, i) => (
              <div key={i} style={{ textAlign: 'center' }}>
                <span style={{
                  fontFamily: 'JetBrains Mono', fontSize: 32, fontWeight: 700,
                  background: 'linear-gradient(135deg, #10B981, #6366F1)',
                  WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                }}>{item.step}</span>
                <h3 style={{ fontFamily: 'Space Grotesk', fontSize: 20, fontWeight: 600, color: '#F1F5F9', margin: '12px 0 8px' }}>
                  {item.title}
                </h3>
                <p style={{ fontSize: 14, color: '#64748B', lineHeight: 1.6 }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Bento Grid ── */}
      <section style={{ maxWidth: 1000, margin: '0 auto', padding: '80px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
          {/* Privacy card */}
          <div style={{
            padding: 32, borderRadius: 16, background: '#111927',
            border: '1px solid rgba(148, 163, 184, 0.08)',
            display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
            minHeight: 220,
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <Shield size={18} color="#10B981" />
                <span style={{ fontSize: 11, fontWeight: 600, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Privacidad
                </span>
              </div>
              <h3 style={{ fontFamily: 'Space Grotesk', fontSize: 22, fontWeight: 700, color: '#F1F5F9', marginBottom: 8 }}>
                Tus datos son solo tuyos
              </h3>
              <p style={{ fontSize: 14, color: '#94A3B8', maxWidth: 400, lineHeight: 1.6 }}>
                Almacenamiento seguro con Supabase. Sin tracking, sin anuncios, sin venta de datos.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
              {['Encriptación', 'Row Level Security', 'Sin terceros'].map(tag => (
                <span key={tag} style={{
                  padding: '4px 12px', borderRadius: 100,
                  background: 'rgba(16,185,129,0.1)', color: '#34D399',
                  fontSize: 12, fontWeight: 500,
                }}>{tag}</span>
              ))}
            </div>
          </div>

          {/* PWA card */}
          <div style={{
            padding: 24, borderRadius: 16, background: '#111927',
            border: '1px solid rgba(148, 163, 184, 0.08)',
            display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
            minHeight: 220,
          }}>
            <div>
              <Smartphone size={18} color="#F59E0B" style={{ marginBottom: 16 }} />
              <h3 style={{ fontFamily: 'Space Grotesk', fontWeight: 600, fontSize: 16, color: '#F1F5F9', marginBottom: 6 }}>
                Instálala
              </h3>
              <p style={{ fontSize: 13, color: '#64748B', lineHeight: 1.6 }}>
                Funciona como app nativa en tu celular o computador. Sin App Store necesaria.
              </p>
            </div>
            <p style={{ fontSize: 11, color: '#475569' }}>Progressive Web App</p>
          </div>
        </div>

        {/* Second row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16, marginTop: 16 }}>
          {/* Command palette card */}
          <div style={{
            padding: 24, borderRadius: 16, background: '#111927',
            border: '1px solid rgba(148, 163, 184, 0.08)',
          }}>
            <Command size={18} color="#8B5CF6" style={{ marginBottom: 16 }} />
            <h3 style={{ fontFamily: 'Space Grotesk', fontWeight: 600, fontSize: 16, color: '#F1F5F9', marginBottom: 6 }}>
              Acceso rápido
            </h3>
            <p style={{ fontSize: 13, color: '#64748B', lineHeight: 1.6, marginBottom: 16 }}>
              Paleta de comandos con ⌘K para hacer cualquier cosa al instante.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <kbd style={{
                padding: '4px 8px', borderRadius: 6, background: '#1A2332',
                color: '#64748B', fontSize: 12, fontFamily: 'JetBrains Mono',
                border: '1px solid rgba(148, 163, 184, 0.12)',
              }}>⌘</kbd>
              <kbd style={{
                padding: '4px 8px', borderRadius: 6, background: '#1A2332',
                color: '#64748B', fontSize: 12, fontFamily: 'JetBrains Mono',
                border: '1px solid rgba(148, 163, 184, 0.12)',
              }}>K</kbd>
            </div>
          </div>

          {/* COP card */}
          <div style={{
            padding: 24, borderRadius: 16, background: '#111927',
            border: '1px solid rgba(148, 163, 184, 0.08)',
            display: 'flex', alignItems: 'center', gap: 24,
          }}>
            <div style={{
              width: 56, height: 56, borderRadius: 16, flexShrink: 0,
              background: 'linear-gradient(135deg, rgba(16,185,129,0.15), rgba(99,102,241,0.15))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{
                fontFamily: 'Space Grotesk', fontSize: 24, fontWeight: 700,
                background: 'linear-gradient(135deg, #10B981, #6366F1)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              }}>$</span>
            </div>
            <div>
              <h3 style={{ fontFamily: 'Space Grotesk', fontWeight: 600, fontSize: 16, color: '#F1F5F9', marginBottom: 4 }}>
                Hecho para Colombia
              </h3>
              <p style={{ fontSize: 13, color: '#64748B', lineHeight: 1.6 }}>
                Formato COP nativo, sin decimales innecesarios. Fechas y formatos en español colombiano.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA Final ── */}
      <section style={{ padding: '80px 24px', textAlign: 'center' }}>
        <h2 style={{
          fontFamily: 'Space Grotesk', fontSize: 'clamp(28px, 4vw, 40px)',
          fontWeight: 700, color: '#F1F5F9', marginBottom: 16,
        }}>
          Comienza a controlar tu dinero{' '}
          <span style={{
            background: 'linear-gradient(135deg, #10B981, #6366F1)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>hoy</span>
        </h2>
        <p style={{ fontSize: 16, color: '#94A3B8', marginBottom: 32, maxWidth: 420, margin: '0 auto 32px' }}>
          Sin tarjeta de crédito. Sin límites. Solo tú y tus finanzas.
        </p>
        <button
          onClick={() => navigate('/app')}
          style={{
            background: '#10B981', color: '#fff', border: 'none',
            padding: '16px 40px', borderRadius: 12, fontWeight: 600, fontSize: 16,
            fontFamily: 'Space Grotesk', cursor: 'pointer',
            display: 'inline-flex', alignItems: 'center', gap: 8,
          }}
        >
          Ir al Dashboard <ArrowUpRight size={18} />
        </button>
      </section>

      {/* ── Footer ── */}
      <footer style={{
        borderTop: '1px solid rgba(148, 163, 184, 0.08)',
        padding: '24px',
      }}>
        <div style={{
          maxWidth: 1100, margin: '0 auto',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 24, height: 24, borderRadius: 6,
              background: 'linear-gradient(135deg, #34D399, #059669)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{ color: '#fff', fontWeight: 700, fontSize: 10, fontFamily: 'Space Grotesk' }}>P</span>
            </div>
            <span style={{ fontSize: 13, color: '#64748B' }}>Platify v2.0</span>
          </div>
          <p style={{ fontSize: 12, color: '#475569' }}>
            Hecho con cuidado para colombianos
          </p>
        </div>
      </footer>
    </div>
  )
}
