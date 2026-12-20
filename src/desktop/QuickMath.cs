using System;
using System.Globalization;

// Only evaluate the bounded, real-valued subset here. Unknown syntax and
// out-of-domain results go to the existing full calculator on Equals.
internal sealed class QuickMath {
    static readonly CultureInfo US = CultureInfo.InvariantCulture;
    readonly string s;
    readonly double angle;
    readonly double? previous;
    int i;
    char Next { get { return i < s.Length ? s[i] : '\0'; } }
    QuickMath(string source, string unit, double? ans) {
        s = source.ToLowerInvariant().Replace('×','*').Replace('÷','/').Replace('−','-');
        previous = ans;
        angle = unit == "RAD" ? 1 : Math.PI / (unit == "GRAD" ? 200 : 180);
    }

    public static bool Try(string source, string unit, double? ans, out double value) {
        value=0;
        if (source.Length == 0 || source.Length > 256) return false;
        try {
            QuickMath p = new QuickMath(source, unit, ans);
            double n=p.Sum();
            if (p.i != source.Length || Double.IsNaN(n) || Double.IsInfinity(n)) return false;
            value=n;
            return true;
        } catch (FormatException) { return false; }
    }

    bool Take(char c) {
        if (Next != c) return false;
        i++;
        return true;
    }
    double Sum() {
        double n=Product();
        while (Next=='+' || Next=='-') {
            char op=s[i++];
            double rhs=Product();
            n=op=='+'?n+rhs:n-rhs;
        }
        return n;
    }
    double Product() {
        double n=Unary();
        while (Next=='*' || Next=='/') {
            char op=s[i++];
            double rhs=Unary();
            if (op=='/' && rhs==0) throw new FormatException();
            n=op=='*'?n*rhs:n/rhs;
        }
        return n;
    }
    double Unary() {
        if (Take('-')) return -Unary();
        if (Take('+')) return Unary();
        double n=Atom();
        if (Take('!')) {
            if (n<0 || n>170 || n!=Math.Truncate(n)) throw new FormatException();
            double x=1;
            for (int k=2;k<=n;k++) x*=k;
            n=x;
        }
        if (Take('²')) return n*n;
        if (Take('³')) return n*n*n;
        if (Take('^')) return Math.Pow(n,Unary());
        return n;
    }
    double Atom() {
        if (Take('π')) return Math.PI;
        int start=i;
        if (Char.IsDigit(Next) || Next=='.') {
            while (Char.IsDigit(Next) || Next=='.') i++;
            double n;
            if (!Double.TryParse(s.Substring(start,i-start),NumberStyles.AllowDecimalPoint,US,out n) ||
                Double.IsInfinity(n)) throw new FormatException();
            return n;
        }
        while (Next>='a' && Next<='z') i++;
        string name=s.Substring(start,i-start);
        if (name=="pi") return Math.PI;
        if (name=="ans" && previous.HasValue) return previous.Value;
        if (name=="e") return Math.E;
        if (!Take('(')) throw new FormatException();
        double x=Sum();
        if (!Take(')')) throw new FormatException();
        switch (name) {
            case "": return x;
            case "sqrt": return Math.Sqrt(x);
            case "ln": return Math.Log(x);
            case "log": return Math.Log10(x);
            case "abs": return Math.Abs(x);
            case "sin": return Trig(Math.Sin(x*angle),x);
            case "cos": return Trig(Math.Cos(x*angle),x);
            case "tan":
                if (Math.Abs(Math.Cos(x*angle))<1e-14) throw new FormatException();
                return Trig(Math.Tan(x*angle),x);
            case "asin": return Math.Asin(x)/angle;
            case "acos": return Math.Acos(x)/angle;
            case "atan": return Math.Atan(x)/angle;
            default: throw new FormatException();
        }
    }
    double Trig(double y,double x) {
        return Math.Abs(y)<1e-15 && Math.Abs(x*angle)>1e-14 ? 0 : y;
    }
    public static string Format(double value, int digits) {
        if (value==0) return "0";
        string formatted=value.ToString("G"+digits,US);
        if (!formatted.Contains("E")) return formatted;
        string[] parts=formatted.Split('E');
        int power=Int32.Parse(parts[1],US);
        if (power>=-8 && power<13) {
            return Double.Parse(formatted,US).ToString("0.########################",US);
        }
        return parts[0]+"e"+(power>0?"+":"")+power;
    }

    // Continued fractions. Only show a ratio that agrees with the value at
    // floating point precision, and keep the denominator readable.
    public static string[] Ratio(double value) {
        double n=Math.Abs(value);
        if (n<1e-9 || n>1e9 || Math.Truncate(n)==n) return null;
        double a=0,b=1,c=1,d=0,x=n;
        for (int k=0;k<28;k++) {
            double q=Math.Floor(x),num=q*b+a,den=q*d+c;
            if (den>100000 || num>9e15) break;
            if (den>1 && Math.Abs(num/den-n)<=n*2e-15)
                return new[]{(value<0?"−":"")+num.ToString("0",US),den.ToString("0",US)};
            if (x==q) break;
            a=b;b=num;c=d;d=den;x=1/(x-q);
        }
        return null;
    }
}
