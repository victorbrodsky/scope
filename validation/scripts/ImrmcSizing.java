// Drives the sizing code of the iMRMC Java application (iMRMC-v4.0.3.jar, FDA/CDRH DIDSR) without its window:
// reads an .imrmc input file, runs the variance analysis of the difference between two modalities (U-statistics,
// the application's default), then calls the application's own "Size a Trial" path (DBRecord.DBRecordSizeFill ->
// StatTest sizing constructor) for each requested design, and prints one JSON object per line.
// Usage: java -Dapple.awt.UIElement=true -cp iMRMC-v4.0.3.jar:. ImrmcSizing input.imrmc modA modB designs.csv
//   designs.csv: lines "NR,N0,N1,effSize,sigLevel" (no header)
import java.io.*;
import java.lang.reflect.Field;
import java.util.*;
import mrmc.core.*;
import mrmc.gui.*;

public class ImrmcSizing {
  static String num(double x) { return Double.isFinite(x) ? Double.toString(x) : "null"; }
  static String arr(double[] a) { StringBuilder s = new StringBuilder("["); for (int i = 0; i < a.length; i++) { if (i > 0) s.append(","); s.append(num(a[i])); } return s.append("]").toString(); }
  public static void main(String[] args) throws Exception {
    MRMC.commandStart = true;                       // the application's own flag: no window is shown, dialogs print to the console
    MRMC app = new MRMC();
    MRMC.run(app, 900, 620);
    Field gf = MRMC.class.getDeclaredField("gui"); gf.setAccessible(true);
    GUInterface gui = (GUInterface) gf.get(null);
    File f = new File(args[0]);
    InputFile in = gui.InputFile1;
    in.fileName = f.getName(); in.filePath = f.getParent(); in.filePathAndName = f.getPath();
    GUInterface.selectedInput = GUInterface.DescInputModeImrmc;
    in.ReadInputFile(gui);
    DBRecord st = gui.DBRecordStat;
    st.flagMLE = 0; st.modalityA = args[1]; st.modalityB = args[2]; st.selectedMod = 3;
    st.DBRecordStatFill(in, st);
    StatTest pilot = new StatTest(st);
    Field msf = DBRecord.class.getDeclaredField("ms_tr"); msf.setAccessible(true);
    double msTr = msf.getDouble(st);
    Field orf = DBRecord.class.getDeclaredField("OR"); orf.setAccessible(true);
    double[][] OR = (double[][]) orf.get(st);
    PrintStream out = System.out;
    out.println("{\"kind\":\"pilot\",\"version\":\"" + MRMC.versionname + "\",\"NR\":" + st.Nreader + ",\"N0\":" + st.Nnormal + ",\"N1\":" + st.Ndisease
      + ",\"AUCsReaderAvg\":" + arr(st.AUCsReaderAvg) + ",\"totalVar\":" + num(st.totalVar) + ",\"ms_tr\":" + num(msTr)
      + ",\"OR_diff\":" + arr(OR[3]) + ",\"OR_A\":" + arr(OR[0]) + ",\"OR_B\":" + arr(OR[1]) + ",\"OR_AB\":" + arr(OR[2])
      + ",\"DF_BDG\":" + num(pilot.DF_BDG) + ",\"DF_Hillis\":" + num(pilot.DF_Hillis) + ",\"pValHillis\":" + num(pilot.pValHillis) + ",\"tStatEst\":" + num(pilot.tStatEst) + "}");
    Field spf = GUInterface.class.getDeclaredField("SizePanel1"); spf.setAccessible(true);
    SizePanel sp = (SizePanel) spf.get(gui);
    DBRecord sz = gui.DBRecordSize;
    BufferedReader br = new BufferedReader(new FileReader(args[3]));
    String line;
    while ((line = br.readLine()) != null) {
      line = line.trim(); if (line.isEmpty()) continue;
      String[] p = line.split(",");
      sp.NreaderJTextField.setText(p[0].trim()); sp.NnormalJTextField.setText(p[1].trim()); sp.NdiseaseJTextField.setText(p[2].trim());
      sp.NumSplitPlotsJTextField.setText("1"); sp.pairedReadersFlag = 1; sp.pairedNormalsFlag = 1; sp.pairedDiseasedFlag = 1;
      sp.effSize = Double.parseDouble(p[3].trim()); sp.sigLevel = Double.parseDouble(p[4].trim());
      sz.selectedMod = 3; sz.flagMLE = 0; sz.modalityA = args[1]; sz.modalityB = args[2];
      sz.Nreader = Integer.parseInt(p[0].trim()); sz.Nnormal = Integer.parseInt(p[1].trim()); sz.Ndisease = Integer.parseInt(p[2].trim());
      boolean ok = sz.DBRecordSizeFill(sp);
      StatTest t = sz.testSize;
      out.println("{\"kind\":\"size\",\"ok\":" + ok + ",\"NR\":" + p[0].trim() + ",\"N0\":" + p[1].trim() + ",\"N1\":" + p[2].trim() + ",\"effSize\":" + num(sp.effSize) + ",\"sigLevel\":" + num(sp.sigLevel)
        + ",\"totalVar\":" + num(sz.totalVar) + ",\"SE\":" + num(sz.SE) + ",\"powerNormal\":" + num(t.powerNormal) + ",\"DF_BDG\":" + num(t.DF_BDG) + ",\"lambdaBDG\":" + num(t.lambdaBDG)
        + ",\"powerBDG\":" + num(t.powerBDG) + ",\"cutoffBDG\":" + num(t.cutoffBDG) + ",\"lambdaHillis\":" + num(t.lambdaHillis) + ",\"DF_Hillis\":" + num(t.DF_Hillis) + ",\"powerHillis\":" + num(t.powerHillis) + ",\"cutoffHillis\":" + num(t.cutoffHillis) + "}");
    }
    System.exit(0);
  }
}
