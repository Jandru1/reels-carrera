import { Composition, AbsoluteFill } from 'remotion';
import { z } from 'zod';
import { Scene1_Title } from './components/Scene1_Title';
import { Scene2_PlayerCard } from './components/Scene2_PlayerCard';
import { Scene3_Stats } from './components/Scene3_Stats';
import { Scene4_Wheel } from './components/Scene4_Wheel';
import { Scene5_Decision } from './components/Scene5_Decision';
import { Scene3D_Stadium } from './components/Scene3D_Stadium';
import { PruebaB } from './components/PruebaB';
import { PruebaC } from './videos/pruebaC/PruebaC';
import { HojaPersonajes } from './components/HojaPersonajes';
import { SimCast } from './components/SimCast';
import { SimFinal } from './videos/simFinal/SimFinal';
import { MotionComic, MOTIONCOMIC_FRAMES } from './videos/motionComic/MotionComic';
import { VariantesMuneco, VariantesMunecoPlus } from './videos/variantes/VariantesMuneco';
import { ExpresionesV4 } from './videos/variantes/ExpresionesV4';
import { HojaPelo } from './videos/reparto/HojaPelo';
import { HojaPrueba } from './videos/reparto/HojaPrueba';
import { HojaRepartoPrueba } from './videos/reparto/HojaRepartoPrueba';
import { HojaReparto } from './videos/reparto/HojaReparto';
import { PruebaB1, PruebaB2 } from './videos/pruebaB3D/PruebaB3D';
import { PruebaSonido } from './videos/pruebaB3D/PruebaSonido';
import { CatalogoAnimaciones, CATALOGO_META } from './videos/CatalogoAnimaciones';
import { CatalogoRevisado, CATALOGO_REVISADO_META } from './videos/CatalogoRevisado';
import { CatalogoSentado, CATALOGO_SENTADO_META } from './videos/CatalogoSentado';
import { HojaEscenarios } from './videos/escenarios/HojaEscenarios';
import { MotorGuion, MOTOR_DEFAULT_PROPS, MotorGuionCuadro, duracionTotalFrames, MotorGuionProps } from './videos/motor/MotorGuion';
import { TeleEstadio, TELE_W, TELE_H } from './videos/escenarios/TeleEstadio';
import { TelePrensa } from './videos/escenarios/TelePrensa';
import { HojaEpisodio0Piezas } from './videos/escenarios/HojaEpisodio0Piezas';
import { HojaEpisodio0Ronda2 } from './videos/escenarios/HojaEpisodio0Ronda2';

export const schema = z.object({
  playerName: z.string().default('Leo Marín'),
  age: z.number().default(17),
  club: z.string().default('CD Atlético Riberas'),
  division: z.string().default('Tercera División'),
  overall: z.number().default(58),
  stats: z.object({
    pace: z.number().default(71),
    shooting: z.number().default(55),
    passing: z.number().default(49),
    dribbling: z.number().default(62),
    physical: z.number().default(50),
  }).default({ pace: 71, shooting: 55, passing: 49, dribbling: 62, physical: 50 }),
  wheelYes: z.number().default(65),
  wheelNo: z.number().default(35),
  accentColor: z.string().default('#a8ff00'),
  groundColor: z.string().default('#0a0a0a'),
});

export const Root = () => {
  const durationInFrames = 450;

  return (
    <>
      <Composition
        id="CareerModeReel"
        component={CareerModeReel}
        durationInFrames={durationInFrames}
        fps={30}
        width={1080}
        height={1920}
        schema={schema}
        defaultProps={schema.parse({})}
      />

      <Composition
        id="Stadium3D"
        component={Stadium3DReel}
        durationInFrames={150} // 5 segundos a 30 fps
        fps={30}
        width={1080}
        height={1920}
      />

      <Composition
        id="PruebaB"
        component={PruebaB}
        durationInFrames={300} // 10 segundos a 30 fps
        fps={30}
        width={1080}
        height={1920}
      />

      <Composition
        id="PruebaC"
        component={PruebaC}
        durationInFrames={450} // 15 segundos a 30 fps
        fps={30}
        width={1080}
        height={1920}
      />

      <Composition
        id="SimFinal"
        component={SimFinal}
        durationInFrames={450} // 15 segundos a 30 fps
        fps={30}
        width={1080}
        height={1920}
      />

      <Composition
        id="SimCast"
        component={SimCast}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
      />

      <Composition
        id="MotionComic"
        component={MotionComic}
        durationInFrames={MOTIONCOMIC_FRAMES} // 15 segundos a 30 fps
        fps={30}
        width={1080}
        height={1920}
      />

      <Composition
        id="VariantesMuneco"
        component={VariantesMuneco}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
      />

      <Composition id="VariantesMunecoPlus" component={VariantesMunecoPlus} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="ExpresionesV4" component={ExpresionesV4} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="HojaPelo" component={HojaPelo} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="HojaPrueba" component={HojaPrueba} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="HojaRepartoPrueba" component={HojaRepartoPrueba} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="HojaReparto" component={HojaReparto} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="PruebaB1" component={PruebaB1} durationInFrames={240} fps={30} width={1080} height={1920} />
      <Composition id="PruebaB2" component={PruebaB2} durationInFrames={240} fps={30} width={1080} height={1920} />
      <Composition id="PruebaSonido" component={PruebaSonido} durationInFrames={240} fps={30} width={1080} height={1920} />
      <Composition
        id="HojaPersonajes"
        component={HojaPersonajes}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
      />

      <Composition
        id="CatalogoAnimaciones"
        component={CatalogoAnimaciones}
        durationInFrames={CATALOGO_META.durationInFrames}
        fps={CATALOGO_META.fps}
        width={1080}
        height={1920}
      />

      <Composition
        id="CatalogoRevisado"
        component={CatalogoRevisado}
        durationInFrames={CATALOGO_REVISADO_META.durationInFrames}
        fps={CATALOGO_REVISADO_META.fps}
        width={1080}
        height={1920}
      />

      <Composition id="HojaEscenarios" component={HojaEscenarios} durationInFrames={1} fps={30} width={1080} height={1920} />

      <Composition
        id="MotorGuion"
        component={MotorGuion}
        durationInFrames={60}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={MOTOR_DEFAULT_PROPS}
        calculateMetadata={({ props }) => ({
          durationInFrames: duracionTotalFrames(props as MotorGuionProps),
          fps: 30,
          width: 1080,
          height: 1920,
        })}
      />

      <Composition
        id="MotorGuionCuadro"
        component={MotorGuionCuadro}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ guion: MOTOR_DEFAULT_PROPS.guion, plano: 1, tiempo: 0 }}
      />

      <Composition
        id="CatalogoSentado"
        component={CatalogoSentado}
        durationInFrames={CATALOGO_SENTADO_META.durationInFrames}
        fps={CATALOGO_SENTADO_META.fps}
        width={1080}
        height={1920}
      />

      <Composition id="TeleEstadio" component={TeleEstadio} durationInFrames={1} fps={30} width={TELE_W} height={TELE_H} />
      <Composition id="TelePrensa" component={TelePrensa} durationInFrames={1} fps={30} width={TELE_W} height={TELE_H} />
      <Composition id="HojaEpisodio0Piezas" component={HojaEpisodio0Piezas} durationInFrames={1} fps={30} width={1080} height={1920} />
      <Composition id="HojaEpisodio0Ronda2" component={HojaEpisodio0Ronda2} durationInFrames={1} fps={30} width={1080} height={1920} />
    </>
  );
};

const CareerModeReel = ({
  playerName, age, club, division, overall, stats,
  wheelYes, wheelNo, accentColor, groundColor
}: z.infer<typeof schema>) => {
  return (
    <AbsoluteFill style={{ backgroundColor: groundColor }}>
      <Scene1_Title from={0} durationInFrames={60} accentColor={accentColor} />
      <Scene2_PlayerCard from={60} durationInFrames={90} playerName={playerName} age={age} club={club} division={division} overall={overall} accentColor={accentColor} />
      <Scene3_Stats from={150} durationInFrames={90} stats={stats} accentColor={accentColor} />
      <Scene4_Wheel from={240} durationInFrames={120} wheelYes={wheelYes} wheelNo={wheelNo} accentColor={accentColor} />
      <Scene5_Decision from={360} durationInFrames={90} accentColor={accentColor} />
    </AbsoluteFill>
  );
};

const Stadium3DReel = () => {
  return (
    <Scene3D_Stadium from={0} durationInFrames={150} />
  );
};